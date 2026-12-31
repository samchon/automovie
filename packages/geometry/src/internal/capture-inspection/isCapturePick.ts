import type {
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickHit,
} from "@automovie/interface";

import { hasCaptureRecordFields } from "../capture-journal/hasCaptureRecordFields";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { isCapturePickHit } from "./isCapturePickHit";

/** Admit the result of one stored pick request. */
export function isCapturePick(
  value: unknown,
): value is IAutoMovieInspectionPick {
  if (!hasCaptureRecordFields(value)) return false;
  const {
    point,
    hits,
    skipped,
    failures,
  }: Readonly<Record<string, unknown>> = value;
  return (
    hasCaptureRecordFields(point) &&
    isFraction(point.u) &&
    isFraction(point.v) &&
    Array.isArray(hits) &&
    hits.every(isCapturePickHit) &&
    hits.every(followsEarlierHit) &&
    Array.isArray(skipped) &&
    skipped.every((path: unknown): boolean => typeof path === "string") &&
    (failures === undefined ||
      (Array.isArray(failures) && failures.every(isFailure)))
  );
}

function isFraction(value: unknown): boolean {
  return typeof value === "number" && value >= 0 && value <= 1;
}

/**
 * Whether a hit comes no earlier than the one before it: by depth, then by path.
 *
 * Two hits of one object at one depth are ordered by triangle. A hit does not
 * store that ordinal, so their order is not judged.
 */
function followsEarlierHit(
  hit: IAutoMovieInspectionPickHit,
  index: number,
  hits: readonly IAutoMovieInspectionPickHit[],
): boolean {
  if (index === 0) return true;
  const earlier: IAutoMovieInspectionPickHit = hits[index - 1]!;
  return (
    earlier.depth < hit.depth ||
    (earlier.depth === hit.depth &&
      compareCodeUnits(earlier.path, hit.path) <= 0)
  );
}

function isFailure(value: unknown): boolean {
  return (
    hasCaptureRecordFields(value) &&
    typeof value.describer === "string" &&
    typeof value.path === "string" &&
    typeof value.message === "string"
  );
}
