import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Refuse a crutch setting with its reason.
 *
 * @param axis The refused setting.
 * @param value Its value.
 * @param reason Why it is refused.
 * @throws Always, an affordance refusal with the staging fix.
 */
export function HumanCrutchStairsRefuse(
  axis: string,
  value: unknown,
  reason: string,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage both crutches on the floor level with the toes, each with a grip and a tip",
  });
}
