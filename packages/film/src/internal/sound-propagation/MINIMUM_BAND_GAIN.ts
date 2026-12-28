/**
 * Linear gain floor (`1e-10`, dimensionless amplitude ratio = `-200 dB`), well
 * below 24-bit PCM dynamic range (`144 dB`), preventing `-Infinity` in log-
 * magnitude cepstral filtering for any non-negative linear band gain.
 */
export const MINIMUM_BAND_GAIN: number = 1e-10;
