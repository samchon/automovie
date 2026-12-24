import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

/**
 * What a production without thresholds of its own is measured with.
 *
 * The levels are the defaults of FFmpeg 6.1.1's `blackdetect`,
 * `freezedetect` and `silencedetect`, as `ffmpeg -h filter=<name>` prints
 * them. The durations are chosen, not measured: a shorter interval that only
 * the encoded film shows may be the encoder's own smoothing of a slow picture.
 */
export const DELIVERY_THRESHOLDS: IAutoMovieDeliveryContentAudit.IThresholds = {
  black: {
    minimumDuration: { ticks: 1, timeBase: [1, 5] },
    minimumPictureRatio: 0.98,
    maximumPixelThreshold: 0.1,
  },
  frozen: {
    minimumDuration: { ticks: 1, timeBase: [1, 2] },
    maximumMeanDifference: 0.001,
  },
  silence: {
    minimumDuration: { ticks: 1, timeBase: [1, 2] },
    maximumAmplitude: 0.001,
  },
};
