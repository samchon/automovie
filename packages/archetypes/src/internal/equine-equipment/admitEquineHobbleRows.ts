import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineStanceRowsPlan } from "../equine-footing/IEquineStanceRowsPlan";

/**
 * Refuse a hobbled plan whose fores stand wider at the cuffs than the strap at
 * the start or any key.
 * @param plan The hobbled hops' plan.
 * @param strap The hobble strap's length, metres.
 * @param apart How far apart a goal stands the fores at the cuffs, metres.
 * @returns The plan, admitted.
 * @throws {AutoMovieArchetypeRefusal} For a start or key that stands the fores wider than the strap.
 */
export function admitEquineHobbleRows(
  plan: IEquineStanceRowsPlan,
  strap: number,
  apart: (goal: IEquineBodyPoseGoal) => number,
): IEquineStanceRowsPlan {
  for (const share of [0, ...plan.keys]) {
    const wide: number = apart(plan.goal(share));
    if (wide > strap)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: "horse",
        axis: "strap",
        value: strap,
        feasible: {
          kind: "range",
          minimum: wide,
          maximum: Infinity,
          unit: "m",
        },
        reason: `the fores stand ${wide} m apart at the cuffs at share ${share} of the hops, wider than the ${strap} m strap`,
        fix: "Hobble with a strap at least as long as the forelegs stand apart at the cuffs.",
      });
  }
  return plan;
}
