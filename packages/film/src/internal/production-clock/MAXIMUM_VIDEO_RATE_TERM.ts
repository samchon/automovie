/**
 * Primary term bound (`1000 × 1001`, dimensionless rational numerator/denominator
 * limit) for video frame-rate reduction.
 *
 * Covers every standard integer and NTSC/SMPTE drop-frame rate up to 1000 fps
 * (`24000/1001`, `30000/1001`, `60000/1001`, `120000/1001`, …) with compact
 * terms before falling back to the signed 32-bit bound
 * {@link MAXIMUM_AVRATIONAL_TERM}.
 */
export const MAXIMUM_VIDEO_RATE_TERM: bigint = 1_001_000n;
