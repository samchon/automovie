import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import type { IDeliveryVideoDetector } from "./IDeliveryVideoDetector";

/** The conditions a delivery's picture is searched for, in report order. */
export const DELIVERY_VIDEO_DETECTORS: readonly IDeliveryVideoDetector[] = [
  {
    name: "black",
    filter: ({ black }: IAutoMovieDeliveryContentAudit.IThresholds): string =>
      `blackdetect=d=0:pic_th=${black.minimumPictureRatio}:pix_th=${black.maximumPixelThreshold}`,
    start: "lavfi.black_start",
    end: "lavfi.black_end",
    startCarrier: "same",
    minimumFrames: 1,
    // A transparent frame decodes as black.
    opaqueOnly: true,
  },
  {
    name: "frozen",
    filter: (
      { frozen }: IAutoMovieDeliveryContentAudit.IThresholds,
      frameSeconds: number,
    ): string => {
      const { ticks, timeBase }: IAutoMovieDeliveryContentAudit.ITimestamp =
        frozen.minimumDuration;
      // The filter counts up to the start of the last frame, so a freeze at the
      // end of the film is one frame short. Starting early keeps it; the audit
      // decides the final duration.
      const microseconds: number = Math.max(
        0,
        Math.floor(
          ((ticks * timeBase[0]) / timeBase[1] - frameSeconds) * 1_000_000,
        ) - 1,
      );
      return `freezedetect=n=${frozen.maximumMeanDifference}:d=${microseconds}us`;
    },
    start: "lavfi.freezedetect.freeze_start",
    end: "lavfi.freezedetect.freeze_end",
    startCarrier: "earlier",
    // One frame cannot repeat another.
    minimumFrames: 2,
    opaqueOnly: false,
  },
];
