import { env } from '@config/env.js';
import { existsSync } from 'node:fs';
import path from 'node:path';

const LOCAL_UPLOAD_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/uploads\/.+)$/i;
const uploadRoot = path.resolve(env.UPLOADS_DIR);

/**
 * Builds the stored URL/path for a newly uploaded public asset.
 * Stores relative paths by default so changing ports or domains never breaks saved URLs.
 */
export const buildPublicUploadUrl = (relativeUploadPath: string): string => {
  const cleanPath = relativeUploadPath.startsWith('/')
    ? relativeUploadPath
    : `/${relativeUploadPath}`;
  const baseUrl = env.UPLOAD_PUBLIC_BASE_URL?.replace(/\/$/, '');
  return baseUrl ? `${baseUrl}${cleanPath}` : cleanPath;
};

/**
 * Normalizes stored avatar URLs and drops references to missing local upload files
 * so clients never request dead localhost origins or nonexistent local files.
 */
export const normalizeAvatarUrl = (avatarUrl?: string | null): string | null => {
  if (!avatarUrl || !avatarUrl.trim()) {
    return null;
  }

  const trimmed = avatarUrl.trim();
  const localhostMatch = trimmed.match(LOCAL_UPLOAD_ORIGIN_REGEX);
  const localPath = localhostMatch
    ? localhostMatch[3]
    : trimmed.startsWith('/uploads/')
      ? trimmed
      : null;

  if (!localPath) {
    return trimmed;
  }

  if (env.STORAGE_PROVIDER === 'local') {
    const relativeInsideUploads = localPath.replace(/^\/uploads\/+/i, '');
    const absolutePath = path.resolve(uploadRoot, relativeInsideUploads);

    if (!absolutePath.startsWith(uploadRoot) || !existsSync(absolutePath)) {
      return null;
    }
  }

  return buildPublicUploadUrl(localPath);
};

export const withNormalizedAvatarUrl = <T extends { avatarUrl?: string | null }>(
  record: T
): T => ({
  ...record,
  avatarUrl: normalizeAvatarUrl(record.avatarUrl)
});
