import type {
  IAutoMovieCaptureRecord,
  IAutoMovieRetainedWorldRootComparison,
} from "@automovie/interface";

import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { readCaptureComparison } from "./readCaptureComparison";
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
  const fields: ICaptureRecordFields | null = readCaptureRecordFields(value);
  const admitted: IAutoMovieCaptureRecord.IComparison | null =
    readCaptureComparison(value);
  return fields === null || admitted === null
    ? null
    : readStoredWorldRoot(fields, admitted);
}
