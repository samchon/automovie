import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { planDeliveryInput } from "./planDeliveryInput";

/**
 * Plans a read-only FFmpeg reference-audit pass over raw top-down RGBA frames
 * streamed directly on standard input (`pipe:0`).
 *
 * When `dropAlpha` is true (opaque film renders), converts `rgba` to `rgb24`
 * before `blackdetect` and `freezedetect` so the 3-plane YUV detector matches
 * an opaque RGB PNG sequence bit for bit.
 */
export function planDeliveryRawPipeDecode(
  width: number,
  height: number,
  frameRate: IAutoMovieDeliveryContentAudit.Ratio,
  thresholds: IAutoMovieDeliveryContentAudit.IThresholds,
  dropAlpha: boolean,
): string[] {
  const [frames, seconds]: IAutoMovieDeliveryContentAudit.Ratio = frameRate;
  const rate: string = seconds === 1 ? String(frames) : `${frames}/${seconds}`;
  const {
    minimumDuration,
    maximumMeanDifference,
  }: IAutoMovieDeliveryContentAudit.IThresholdsFrozen = thresholds.frozen;
  const freezeSeconds: number =
    (minimumDuration.ticks * minimumDuration.timeBase[0]) /
    minimumDuration.timeBase[1];
  const detectorMicroseconds: number = Math.max(
    0,
    Math.floor((freezeSeconds - seconds / frames) * 1_000_000) - 1,
  );
  const filters: string[] = [
    "showinfo=checksum=0",
    ...(dropAlpha ? ["format=rgb24"] : []),
    "blackdetect=d=0:" +
      "pic_th=" +
      thresholds.black.minimumPictureRatio +
      ":pix_th=" +
      thresholds.black.maximumPixelThreshold,
    "freezedetect=n=" +
      maximumMeanDifference +
      ":d=" +
      detectorMicroseconds +
      "us",
    "metadata=mode=print",
  ];
  return [
    ...planDeliveryInput("pipe:0", [
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgba",
      "-video_size",
      `${width}x${height}`,
      "-framerate",
      rate,
    ]),
    "-map",
    "0:v:0",
    "-an",
    "-vf",
    filters.join(","),
    "-fps_mode",
    "passthrough",
    "-f",
    "null",
    "-",
  ];
}
