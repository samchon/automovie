import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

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
  if (strict ? after > before : after >= before) return;
  throw new AutoMovieMotionHumanRefusal({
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
  });
}
