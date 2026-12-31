import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { isCount } from "../capture-journal/isCount";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { readShotTime } from "./readShotTime";

/** Read a recorded film clock and any source-local address. */
export function readTime(
  value: unknown,
): IAutoMovieInspectionDiagnostics.ITime | null {
  const fields: ICaptureRecordFields | null = readCaptureRecordFields(value);
  if (fields === null) return null;
  return typeof fields.filmTime === "number" &&
    (fields.outputFrame === undefined || isCount(fields.outputFrame)) &&
    (fields.shot === undefined || readShotTime(fields.shot) !== null)
    ? (value as IAutoMovieInspectionDiagnostics.ITime)
    : null;
}
