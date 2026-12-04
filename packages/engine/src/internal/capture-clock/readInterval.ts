import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";
import { readTimeField } from "./readTimeField";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * Read one ordered witness or uncovered interval on the film clock.
 */
export function readInterval(
  value: unknown,
): IAutoMovieInspectionDiagnostics.IInterval | null {
  const fields: IFields | null = fieldsOf(value);
  if (fields === null) return null;
  const start: number | null = readTimeField(fields.start, fields.from);
  const end: number | null = readTimeField(fields.end, fields.to);
  if (start === null || end === null || !(start <= end)) return null;
  if (fields.from === undefined && fields.to === undefined)
    return value as IAutoMovieInspectionDiagnostics.IInterval;
  const { from: _from, to: _to, ...rest } = fields;
  return { ...rest, start, end };
}
