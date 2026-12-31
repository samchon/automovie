import type {
  IAutoMovieCaptureRecord,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import { readInterval } from "../capture-clock/readInterval";
import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { readCaptureValues } from "../capture-journal/readCaptureValues";

/**
 * Read unresolved compared errors, keeping unbounded historical entries
 * conservative.
 */
export function readUnmatchedErrors(
  value: unknown,
): readonly IAutoMovieCaptureRecord.IUnmatchedError[] | null {
  if (value === undefined || value === null) return [];
  const comparison: ICaptureRecordFields | null = readCaptureRecordFields(value);
  if (comparison === null) return null;
  const findings: ICaptureRecordFields | null = readCaptureRecordFields(comparison.findings);
  if (comparison.findings === undefined || findings?.success === false)
    return [];
  if (findings?.success !== true || !Array.isArray(findings.entries))
    return null;
  const errors: IAutoMovieCaptureRecord.IUnmatchedError[] = [];
  for (const value of findings.entries) {
    const entry: ICaptureRecordFields | null = readCaptureRecordFields(value);
    if (
      entry === null ||
      (entry.category !== "error" && entry.category !== "warning")
    )
      return null;
    if (entry.state !== "unmatched" || entry.category !== "error") continue;
    const { scope, check, key }: ICaptureRecordFields = entry;
    if (
      typeof scope !== "string" ||
      typeof check !== "string" ||
      typeof key !== "string"
    )
      return null;
    const uncovered: readonly IAutoMovieInspectionDiagnostics.IInterval[] | null =
      readCaptureValues(entry.uncovered, readInterval);
    errors.push({
      scope,
      check,
      key,
      ...(uncovered === null ? {} : { uncovered }),
    });
  }
  return errors;
}
