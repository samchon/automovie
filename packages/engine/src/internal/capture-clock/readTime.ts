import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import { isCount } from "../capture-journal/isCount";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";
import { readShotTime } from "./readShotTime";
import { readTimeField } from "./readTimeField";

/**
 * Read a recorded film clock and any source-local address. Stored captures
 * can still use the former seconds field names.
 */
export function readTime(
  value: unknown,
): IAutoMovieInspectionDiagnostics.ITime | null {
  const fields: IFields | null = fieldsOf(value);
  if (fields === null) return null;
  const filmTime: number | null = readTimeField(
    fields.filmTime,
    fields.filmSeconds,
  );
  if (
    filmTime === null ||
    (fields.outputFrame !== undefined && !isCount(fields.outputFrame))
  )
    return null;
  const shot: IAutoMovieInspectionDiagnostics.IShotTime | null | undefined =
    fields.shot === undefined ? undefined : readShotTime(fields.shot);
  if (shot === null) return null;
  if (fields.filmSeconds === undefined && shot === fields.shot)
    return value as IAutoMovieInspectionDiagnostics.ITime;
  const { filmSeconds: _filmSeconds, shot: _shot, ...rest } = fields;
  return { ...rest, filmTime, ...(shot === undefined ? {} : { shot }) };
}
