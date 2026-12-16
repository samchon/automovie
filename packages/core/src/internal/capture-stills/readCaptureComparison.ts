import type {
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureRecord,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import { readAudit } from "../capture-inspection/readAudit";
import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import type { IStoredCaptureRecord as IRecord } from "../capture-journal/IStoredCaptureRecord";
import { isCaptureFileName as isFileName } from "../capture-journal/isCaptureFileName";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";
import { readCaptureValues } from "../capture-journal/readCaptureValues";
import { readStoredCaptureRecord as readRecord } from "../capture-journal/readStoredCaptureRecord";
import { readComparisonCell } from "./readComparisonCell";

/**
 * Read a complete round with comparable cells, any valid retained source
 * trails, and any recorded audit. A legacy row can omit the trails.
 */
export function readCaptureComparison(
  value: unknown,
): IAutoMovieCaptureRecord.IComparison | null {
  const record: IRecord | null = readRecord(fieldsOf(value));
  if (record?.type !== "complete") return null;
  const { files }: IFields = record.fields;
  if (!Array.isArray(files) || !files.every(isFileName)) return null;
  const rows: readonly IAutoMovieCaptureCellRecord[] | null =
    readCaptureValues(record.fields.rows, readComparisonCell);
  if (rows === null) return null;
  const revision: unknown = record.fields.revision;
  if (revision !== undefined && typeof revision !== "string") return null;
  const source: IAutoMovieCaptureRecord.IComparison =
    revision === undefined ? { rows } : { rows, revision };
  if (record.fields.diagnostics === undefined) return source;
  const diagnostics: IAutoMovieInspectionDiagnostics.IAudit | null =
    readAudit(record.fields.diagnostics);
  return diagnostics === null ? null : { ...source, diagnostics };
}
