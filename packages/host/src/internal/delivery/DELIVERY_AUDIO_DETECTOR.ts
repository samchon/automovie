import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

/** The condition `createDeliveryAudioScan` finds in a delivery's sound. */
export const DELIVERY_AUDIO_DETECTOR: Extract<
  IAutoMovieDeliveryContentAudit.Detector,
  "silence"
> = "silence";
