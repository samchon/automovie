import type {
  IAutoMovieCaptureRecord,
  IAutoMovieRetainedWorldRootComparison,
} from "@automovie/interface";

import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { isPositiveNumber } from "./isPositiveNumber";
import { readStoredWorldRootCue } from "./readStoredWorldRootCue";
import { readStoredWorldRootSource } from "./readStoredWorldRootSource";

/**
 * Decode a capture record's retained world root from parsed JSON text read from
 * disk. The fields are untyped until each is narrowed here; JSON numbers are
 * never NaN or infinite, so only their domain (positive rates, nonnegative
 * times, an integer entry index) is checked.
 */
export function readStoredWorldRoot(
  value: ICaptureRecordFields,
  comparison: IAutoMovieCaptureRecord.IComparison,
): IAutoMovieRetainedWorldRootComparison.IAdmittedRecord | null {
  const subject: ICaptureRecordFields | null = readCaptureRecordFields(
    value.subject,
  );
  const source: unknown = readCaptureRecordFields(value.section)?.worldRoot;
  const admitted:
    | IAutoMovieRetainedWorldRootComparison.ISource
    | null
    | undefined =
    source === undefined ? undefined : readStoredWorldRootSource(source);
  const cue: IAutoMovieRetainedWorldRootComparison.ICue | null | undefined =
    value.playedCue === undefined
      ? undefined
      : readStoredWorldRootCue(value.playedCue);
  const files: unknown = value.files;
  if (
    subject === null ||
    typeof subject.name !== "string" ||
    subject.name.trim() === "" ||
    !isPositiveNumber(subject.fps) ||
    !isPositiveNumber(subject.durationSeconds) ||
    (value.video !== undefined && value.video !== null) ||
    !Array.isArray(files) ||
    admitted === null ||
    cue === null
  )
    return null;
  return {
    subject: subject.name,
    fps: subject.fps,
    durationSeconds: subject.durationSeconds,
    rows: comparison.rows,
    files,
    ...(admitted === undefined ? {} : { source: admitted }),
    ...(cue === undefined ? {} : { cue }),
  };
}
