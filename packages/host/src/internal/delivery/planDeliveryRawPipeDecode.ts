import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { planDeliveryInput } from "./planDeliveryInput";
import { planDeliveryVideoAudit } from "./planDeliveryVideoAudit";

/**
 * Plans a read-only FFmpeg reference-audit pass over raw top-down RGBA frames
 * streamed directly on standard input (`pipe:0`).
 *
 * When `dropAlpha` is true (opaque film renders), converts `rgba` to `rgb24`
 * (or `rgba64le` to `rgb48le` when `deep` is true) before the detectors, so
 * that they see an opaque RGB image sequence bit for bit.
 */
export function planDeliveryRawPipeDecode(
  width: number,
  height: number,
  frameRate: IAutoMovieDeliveryContentAudit.Ratio,
  thresholds: IAutoMovieDeliveryContentAudit.IThresholds,
  dropAlpha: boolean,
  deep: boolean = false,
): string[] {
  const [frames, seconds]: IAutoMovieDeliveryContentAudit.Ratio = frameRate;
  return [
    ...planDeliveryInput("pipe:0", [
      "-f",
      "rawvideo",
      "-pix_fmt",
      deep ? "rgba64le" : "rgba",
      "-video_size",
      `${width}x${height}`,
      "-framerate",
      seconds === 1 ? String(frames) : `${frames}/${seconds}`,
    ]),
    ...planDeliveryVideoAudit(
      frameRate,
      thresholds,
      dropAlpha ? [deep ? "format=rgb48le" : "format=rgb24"] : [],
    ),
  ];
}
