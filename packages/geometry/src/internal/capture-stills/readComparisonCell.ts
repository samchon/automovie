import type { IAutoMovieCaptureCellRecord } from "@automovie/interface";

import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { isCaptureFileName } from "../capture-journal/isCaptureFileName";
import { isCount } from "../capture-journal/isCount";
import { isNullableString } from "../capture-journal/isNullableString";
import { isStrings } from "../capture-journal/isStrings";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { hasCellAddress } from "./hasCellAddress";
import { isCaptureInspection } from "./isCaptureInspection";
import { isResolution } from "./isResolution";
import { readStill } from "./readStill";

/**
 * Read the full cell metadata retained for round comparison, including the
 * build-up stage a staged round pairs its cells by.
 */
export function readComparisonCell(
  value: unknown,
): IAutoMovieCaptureCellRecord | null {
  const row: ICaptureRecordFields | null = readCaptureRecordFields(value);
  if (row === null || !hasCellAddress(row)) return null;
  const selection: ICaptureRecordFields | null = readCaptureRecordFields(row.selection);
  if (
    !isCount(row.index) ||
    !isCaptureFileName(row.name) ||
    !isCaptureFileName(row.sheet) ||
    !isCount(row.row) ||
    !isCount(row.column) ||
    !isNullableString(row.label) ||
    (row.stage !== undefined && typeof row.stage !== "string") ||
    selection === null ||
    !isStrings(selection.parts) ||
    !(
      selection.kind === "whole" ||
      ((selection.kind === "alone" || selection.kind === "neighbours") &&
        typeof selection.unit === "string")
    )
  )
    return null;
  if (row.success === false)
    return typeof row.cause === "string" &&
      row.motionTrails === undefined &&
      row.inspection === undefined
      ? (value as IAutoMovieCaptureCellRecord)
      : null;
  if (
    (row.inspection !== undefined && !isCaptureInspection(row.inspection)) ||
    typeof row.hash !== "string" ||
    !isNullableString(row.backend) ||
    !isNullableString(row.camera) ||
    !isNullableString(row.repeat) ||
    (row.resolved !== null &&
      (!Array.isArray(row.resolved) || !row.resolved.every(isResolution)))
  )
    return null;
  return readStill(row) as IAutoMovieCaptureCellRecord | null;
}
