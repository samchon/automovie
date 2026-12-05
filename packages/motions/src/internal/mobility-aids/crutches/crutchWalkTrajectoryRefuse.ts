import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Refuse a crutch or route setting with its reason.
 *
 * @param axis The refused setting.
 * @param value Its value.
 * @param reason Why it is refused.
 * @returns Never; it throws.
 * @throws Always, an affordance refusal with the staging fix.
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
