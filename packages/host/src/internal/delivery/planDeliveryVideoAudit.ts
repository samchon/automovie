import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { DELIVERY_VIDEO_DETECTORS } from "./DELIVERY_VIDEO_DETECTORS";
import type { IDeliveryVideoDetector } from "./IDeliveryVideoDetector";

/**
 * Plan the output half of a decode that reports each frame's clock and every
 * detector's transitions on stderr and writes no picture.
 *
 * @param convert Filters between the clock and the detectors.
 */
export function planDeliveryVideoAudit(
  frameRate: IAutoMovieDeliveryContentAudit.Ratio,
  thresholds: IAutoMovieDeliveryContentAudit.IThresholds,
  convert: readonly string[] = [],
  detectors: readonly IDeliveryVideoDetector[] = DELIVERY_VIDEO_DETECTORS,
): string[] {
  const [frames, seconds]: IAutoMovieDeliveryContentAudit.Ratio = frameRate;
  return [
    "-map",
    "0:v:0",
    "-an",
    "-vf",
    [
      "showinfo=checksum=0",
      ...convert,
      ...detectors.map((detector: IDeliveryVideoDetector): string =>
        detector.filter(thresholds, seconds / frames),
      ),
      "metadata=mode=print",
    ].join(","),
    "-fps_mode",
    "passthrough",
    "-f",
    "null",
    "-",
  ];
}
