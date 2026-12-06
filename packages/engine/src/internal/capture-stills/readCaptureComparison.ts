import { readAudit } from "../capture-inspection/readAudit";
import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import { isCaptureFileName as isFileName } from "../capture-journal/isCaptureFileName";
import type { IStoredCaptureRecord as IRecord } from "../capture-journal/IStoredCaptureRecord";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";
import { readCaptureValues } from "../capture-journal/readCaptureValues";
import { readStoredCaptureRecord as readRecord } from "../capture-journal/readStoredCaptureRecord";
import { readComparisonCell } from "./readComparisonCell";
import type { IAutoMovieCaptureCellRecord, IAutoMovieCaptureRecord, IAutoMovieInspectionDiagnostics } from "@automovie/interface";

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
  if (record.fields.diagnostics === undefined) return { rows };
  const diagnostics: IAutoMovieInspectionDiagnostics.IAudit | null =
    readAudit(record.fields.diagnostics);
  return diagnostics === null ? null : { rows, diagnostics };
}
