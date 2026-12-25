import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";

/**
 * Read the shot-local clock attached to an inspection time.
 */
export function readShotTime(
  value: unknown,
): IAutoMovieInspectionDiagnostics.IShotTime | null {
  const fields: IFields | null = fieldsOf(value);
  return fields !== null &&
    typeof fields.path === "string" &&
    typeof fields.time === "number"
    ? (value as IAutoMovieInspectionDiagnostics.IShotTime)
    : null;
}
