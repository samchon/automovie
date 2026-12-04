import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/*
 * Refuse a crutch or route setting with its reason.
 * Parameter axis: The refused setting.
 * Parameter value: Its value.
 * Parameter reason: Why it is refused.
 * Returns: Never; it throws.
 * Always, an affordance refusal with the staging fix.
 */
export function crutchWalkTrajectoryRefuse(axis: string, value: unknown, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage both crutches on the floor beside the body, each with a grip and a tip, and give stations",
  });
}
