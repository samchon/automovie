import type { IAutoMovieInspectionPick } from "@automovie/interface";

import { hasCaptureRecordFields as isObject } from "../capture-journal/hasCaptureRecordFields";
import { isCapturePickHit } from "./isCapturePickHit";

/** Admit the result of one stored pick request. */
export function isCapturePick(
  value: unknown,
): value is IAutoMovieInspectionPick {
  if (!isObject(value)) return false;
  const { point, hits, skipped }: Readonly<Record<string, unknown>> = value;
  return (
    isObject(point) &&
    typeof point.u === "number" &&
    typeof point.v === "number" &&
    Array.isArray(hits) &&
    hits.every(isCapturePickHit) &&
    Array.isArray(skipped) &&
    skipped.every((path: unknown): boolean => typeof path === "string")
  );
}
