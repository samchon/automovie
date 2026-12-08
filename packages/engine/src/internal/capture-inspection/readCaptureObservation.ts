import type {
  IAutoMovieCaptureRecord,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import type { IStoredCaptureRecord as IRecord } from "../capture-journal/IStoredCaptureRecord";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";
import { readCaptureValues } from "../capture-journal/readCaptureValues";
import { readStoredCaptureRecord as readRecord } from "../capture-journal/readStoredCaptureRecord";
import { readCell } from "../capture-stills/readCell";
import { readObservations } from "./readObservations";
import { readUnmatchedErrors } from "./readUnmatchedErrors";

/**
 * Read diagnostic evidence from a complete round. Older observations can omit
 * sheet layout and audit counters; they still need usable cell clocks,
 * coverage, findings, and still identities. Coverage can retain the paths and
 * static or swept basis the checker supplied. Drawn rows can carry
 * source-backed motion trail segments with aligned clocks and positions.
 * Malformed retained trails make the record unreadable. Hash and scope
 * verification are the consumer's responsibility.
 */
export function readCaptureObservation(
  value: unknown,
): IAutoMovieCaptureRecord.IObservation {
  const raw: IFields | null = fieldsOf(value);
  if (raw === null || (raw.type === undefined && raw.state === undefined))
    return { success: false, reason: "missing" };
  const record: IRecord | null = readRecord(raw);
  if (record?.type !== "complete")
    return { success: false, reason: "unfinished" };
  const { subject, rows, comparison }: IFields = record.fields;
  const name: unknown = fieldsOf(subject)?.name;
  if (typeof name !== "string" || !Array.isArray(rows))
    return { success: false, reason: "malformed" };

  const diagnostics: IAutoMovieInspectionDiagnostics.IObservations | null =
    readObservations(record.fields.diagnostics);
  if (diagnostics === null) return { success: false, reason: "malformed" };
  const admitted: readonly IAutoMovieCaptureRecord.IObservationCell[] | null =
    readCaptureValues(rows, readCell);
  if (admitted === null) return { success: false, reason: "malformed" };
  const unmatched: readonly IAutoMovieCaptureRecord.IUnmatchedError[] | null =
    readUnmatchedErrors(comparison);
  if (unmatched === null) return { success: false, reason: "malformed" };
  return {
    success: true,
    subject: name,
    rows: admitted,
    coverage: diagnostics.coverage,
    episodes: diagnostics.episodes,
    unmatched,
  };
}
