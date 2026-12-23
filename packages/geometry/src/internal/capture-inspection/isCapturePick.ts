import type { IAutoMovieInspectionPick } from "@automovie/interface";

import { hasCaptureRecordFields as isObject } from "../capture-journal/hasCaptureRecordFields";
import { isCapturePickHit } from "./isCapturePickHit";

/** Admit the result of one stored pick request. */
export function isCapturePick(
  value: unknown,
): value is IAutoMovieInspectionPick {
  if (!isObject(value)) return false;
  const {
    point,
    hits,
    skipped,
    failures,
  }: Readonly<Record<string, unknown>> = value;
  return (
    isObject(point) &&
    typeof point.u === "number" &&
    typeof point.v === "number" &&
    Array.isArray(hits) &&
    hits.every(isCapturePickHit) &&
    Array.isArray(skipped) &&
    skipped.every((path: unknown): boolean => typeof path === "string") &&
    (failures === undefined ||
      (Array.isArray(failures) && failures.every(isFailure)))
  );
}

function isFailure(value: unknown): boolean {
  return (
    isObject(value) &&
    typeof value.describer === "string" &&
    typeof value.path === "string" &&
    typeof value.message === "string"
  );
}
