import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";

/**
 * Read one ordered witness or uncovered interval on the film clock.
 */
export function readInterval(
  value: unknown,
): IAutoMovieInspectionDiagnostics.IInterval | null {
  const fields: ICaptureRecordFields | null = readCaptureRecordFields(value);
  return fields !== null &&
    typeof fields.start === "number" &&
    typeof fields.end === "number" &&
    fields.start <= fields.end
    ? (value as IAutoMovieInspectionDiagnostics.IInterval)
    : null;
}
