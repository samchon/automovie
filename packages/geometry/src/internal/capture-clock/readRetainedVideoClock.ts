import type {
  IAutoMovieCaptureClockError,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometryCaptureRecord } from "../../render/AutoMovieGeometryCaptureRecord";
import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { isCount } from "../capture-journal/isCount";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { isSha256Digest } from "../capture-stills/isSha256Digest";
import { isRatio } from "../film-shared/isRatio";

/**
 * Read an available decoder clock once and keep the exact native ticks.
 */
export function readRetainedVideoClock(
  video: unknown,
): AutoMovieGeometryCaptureRecord.IRetainedVideoClock {
  const presentation: ICaptureRecordFields | null = readCaptureRecordFields(readCaptureRecordFields(video)?.presentation);
  if (presentation === null || presentation.success !== true)
    return unusable("missing", "$input.video.presentation", presentation);
  const { fileSha256, streamIndex, timeBase, frames }: ICaptureRecordFields = presentation;
  if (
    !isSha256Digest(fileSha256) ||
    !isCount(streamIndex) ||
    !isRatio(timeBase) ||
    !Array.isArray(frames)
  )
    return unusable("missing", "$input.video.presentation", presentation);

  const times: Map<number, IAutoMovieDeliveryContentAudit.ITimestamp> =
    new Map();
  for (const [index, frame] of frames.entries()) {
    const point: ICaptureRecordFields | null = readCaptureRecordFields(frame);
    if (
      point === null ||
      !isCount(point.frame) ||
      typeof point.ticks !== "number" ||
      !Number.isSafeInteger(point.ticks) ||
      times.has(point.frame)
    )
      return unusable("invalid-frame", `$input.video.presentation.frames[${index}]`, frame);
    times.set(point.frame, { ticks: point.ticks, timeBase });
  }
  return {
    success: true,
    value: { type: "exact", fileSha256, streamIndex, times },
  };

  function unusable(
    reason: AutoMovieGeometryCaptureRecord.IUnusableClock["reason"],
    path: string,
    value: unknown,
  ): IAutoMovieResult.IFailure<AutoMovieGeometryCaptureRecord.IUnusableClock, IAutoMovieCaptureClockError> {
    return {
      success: false,
      value: { type: "unusable", reason },
      errors: [
        {
          domain: "inspection",
          kind: "capture-record",
          type: "clock",
          severity: "error",
          path,
          value,
          expected: "Exact presentation ticks and distinct native frame indices for the decoded stream",
          reason: reason === "missing"
            ? "The retained video has no usable presentation clock."
            : "The retained clock has an invalid or repeated frame.",
          fix: "Retain the decoder's native frame indices and exact presentation timestamps from the same stream.",
        },
      ],
    };
  }
}
