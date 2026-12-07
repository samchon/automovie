import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * A rope course's refusal from its positional fields.
 */
export function ropeCourseRefusal(
  kind: ConstructorParameters<typeof AutoMovieMotionHumanRefusal>[0]["kind"],
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({ kind, axis, value, reason, fix });
}
