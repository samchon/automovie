import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import { relaxHumanLimbShares } from "./relaxHumanLimbShares";

/**
 * The seated F1 posterior showed several parallel shelves even at 25°
 * flexion. Spread the transferred thigh share over the connected saddle
 * before evaluating correctives. Treat both femurs as a single group so
 * the midline has one continuous scalar field. Keep the donor split between
 * sides and twist joints, and never borrow from the spine or lower leg.
 */
export function relaxHumanHipWeights(
  binding: IHumanBodyWeightBinding,
  slots: ArrayLike<number>,
  weights: number[],
): void {
  const groups = binding.palette.map((name) =>
    name === "hips" ? -1 : name.startsWith("rightUpperLeg") || name.startsWith("leftUpperLeg") ? 1 : 0);
  relaxHumanLimbShares(binding, slots, weights, groups, groups);
}
