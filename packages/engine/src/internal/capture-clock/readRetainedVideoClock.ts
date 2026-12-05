import { AutoMovieEngineFrameClock } from "../../film/AutoMovieEngineFrameClock";
import type { AutoMovieEngineCaptureRecord } from "../../render/AutoMovieEngineCaptureRecord";
import { AutoMovieEnginePicture } from "../../render/AutoMovieEnginePicture";
import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import { isCount } from "../capture-journal/isCount";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";
import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

/**
 * Read an available decoder clock once and keep the exact native ticks.
 */
export function readRetainedVideoClock(
  video: unknown,
): AutoMovieEngineCaptureRecord.IRetainedVideoClock {
  const presentation: IFields | null = fieldsOf(fieldsOf(video)?.presentation);
  if (presentation === null || presentation.success !== true)
    return { success: false, reason: "missing" };
  const { fileSha256, streamIndex, timeBase, frames }: IFields = presentation;
  if (
    !AutoMovieEnginePicture.isRawSha256(fileSha256) ||
    !isCount(streamIndex) ||
    !AutoMovieEngineFrameClock.isRatio(timeBase) ||
    !Array.isArray(frames)
  )
    return { success: false, reason: "missing" };

  const times: Map<number, IAutoMovieDeliveryContentAudit.ITimestamp> =
    new Map();
  for (const frame of frames) {
    const point: IFields | null = fieldsOf(frame);
    if (
      point === null ||
      !isCount(point.frame) ||
      typeof point.ticks !== "number" ||
      !Number.isSafeInteger(point.ticks) ||
      times.has(point.frame)
    )
      return { success: false, reason: "invalid-frame" };
    times.set(point.frame, { ticks: point.ticks, timeBase });
  }
  return { success: true, fileSha256, streamIndex, times };
}
