import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";
import { readTimeField } from "./readTimeField";

/**
 * Read the shot-local clock attached to an inspection time.
 */
export function readShotTime(
  value: unknown,
): IAutoMovieInspectionDiagnostics.IShotTime | null {
  const fields: IFields | null = fieldsOf(value);
  if (fields === null || typeof fields.path !== "string") return null;
  const time: number | null = readTimeField(fields.time, fields.seconds);
  if (time === null) return null;
  if (fields.seconds === undefined)
    return value as IAutoMovieInspectionDiagnostics.IShotTime;
  const { seconds: _seconds, path, ...rest } = fields;
  return { ...rest, path, time };
}
