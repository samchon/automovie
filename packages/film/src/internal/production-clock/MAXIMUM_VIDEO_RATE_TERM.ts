/**
 * The primary term bound for rational video frame-rate approximation: the
 * largest numerator or denominator kept before falling back to 32-bit bounds.
 */
export const MAXIMUM_VIDEO_RATE_TERM: bigint = 1_001_000n;
