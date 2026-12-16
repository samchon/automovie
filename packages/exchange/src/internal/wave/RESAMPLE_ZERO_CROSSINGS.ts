/**
 * Zero crossings on each side of the interpolation centre.
 *
 * At 90% rolloff the 80 dB Kaiser design spans 2 × 32 / 0.9 ≈ 71 samples.
 * Its transition width (A − 8) / (2.285 M) is about 1.7 kHz at 24 kHz
 * (Oppenheim and Schafer, Discrete-Time Signal Processing, 3rd ed., §7.6).
 */
export const RESAMPLE_ZERO_CROSSINGS: number = 32;
