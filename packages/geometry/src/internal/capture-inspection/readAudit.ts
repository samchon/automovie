import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { isCount } from "../capture-journal/isCount";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { readObservations } from "./readObservations";

/**
 * Check those audit summary fields a complete comparison retains.
 */
export function readAudit(
  value: unknown,
): IAutoMovieInspectionDiagnostics.IAudit | null {
  const fields: ICaptureRecordFields | null = readCaptureRecordFields(value);
  if (
    fields === null ||
    !isCount(fields.observedOutputFrames) ||
    (fields.expectedOutputFrames !== undefined &&
      !isCount(fields.expectedOutputFrames)) ||
    typeof fields.hasBlockingFinding !== "boolean" ||
    typeof fields.unresolvedRequiredCoverage !== "boolean"
  )
    return null;
  return readObservations(
    value,
  ) as IAutoMovieInspectionDiagnostics.IAudit | null;
}
