import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * The jump's refusal.
 */
export function refusal(
  axis: string,
  value: unknown,
  reason: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis,
    value,
    reason,
    fix: "deploy higher or jump from higher",
  });
}
