/**
 * Test one archive's byte length against the store's budget.
 *
 * One GiB per capture archive. The reader applies its own byte budget. An
 * archive includes at least an eight-byte prefix and a SHA-256 trailer.
 */
export function acceptableHumanSkinArchiveSize(size: number): boolean {
  return Number.isSafeInteger(size) && size >= 40 && size <= MAXIMUM_BYTES;
}

/** The most bytes one prepared skin archive may hold. */
export const MAXIMUM_BYTES: number = 1024 * 1024 * 1024;
