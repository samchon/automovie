import type {
  IAutoMovieCaptureRecord,
  IAutoMovieRetainedWorldRootComparison,
} from "@automovie/interface";

import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";
import { readCaptureComparison as comparison } from "./readCaptureComparison";
import { readStoredWorldRoot } from "./readStoredWorldRoot";

/**
 * Read a complete capture record for a retained world-root comparison.
 *
 * @param value Parsed bytes of a capture record.
 * @returns The subject clock, rows, files, measured root and played cue, or
 *   null when the record is not a complete comparable round.
 */
export function readCaptureWorldRoot(
  value: unknown,
): IAutoMovieRetainedWorldRootComparison.IAdmittedRecord | null {
  const fields: IFields | null = fieldsOf(value);
  const admitted: IAutoMovieCaptureRecord.IComparison | null =
    comparison(value);
  return fields === null || admitted === null
    ? null
    : readStoredWorldRoot(fields, admitted);
}
