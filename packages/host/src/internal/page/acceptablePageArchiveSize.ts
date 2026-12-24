import { PAGE_ARCHIVE_BYTES } from "./PAGE_ARCHIVE_BYTES";

/**
 * Test one archive's byte length against the store's budget.
 *
 * The reader applies its own byte budget. An archive includes at least an
 * eight-byte prefix and a SHA-256 trailer.
 */
export function acceptablePageArchiveSize(size: number): boolean {
  return Number.isSafeInteger(size) && size >= 40 && size <= PAGE_ARCHIVE_BYTES;
}
