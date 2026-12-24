import type { IStorageLimit } from "../production/IStorageLimit";
import { readStorageLimit } from "../production/readStorageLimit";
import { PAGE_ARCHIVE_LIMIT } from "./PAGE_ARCHIVE_LIMIT";

/**
 * Read the limit of the stored archives and compiler results from
 * `automovie.archives`, as `readStorageLimit` describes it.
 */
export function readPageArchiveLimit(root: string): IStorageLimit {
  return readStorageLimit(root, "archives", PAGE_ARCHIVE_LIMIT);
}
