import type { IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/**
 * Refuses an instant that does not come after the one before it (strictly where
 * the move between them takes time).
 */
export function ordered(
  axis: string,
  before: number,
  after: number,
  strict: boolean,
): void {
  requireHumanValidation(admitDriveOrder(axis, before, after, strict));
}

/** Admit adjacent drive instants and retain the original authored bound. */
export function admitDriveOrder(
  axis: string,
  before: number,
  after: number,
  strict: boolean,
  filmTime?: number,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  if (strict ? after > before : after >= before) return { success: true, value: after };
  return refuseHumanMotion({
    kind: "parameter",
    axis,
    value: after,
    feasible: {
      kind: "range",
      minimum: before,
      maximum: null,
      unit: "s",
      ...(strict ? { open: "minimum" as const } : {}),
    },
    reason: `the ${axis} instant at ${after} s comes before ${before} s`,
    fix: "name the drive's instants in clock order",
  }, filmTime);
}
