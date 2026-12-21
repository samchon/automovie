import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import { relaxHumanLegShares } from "./relaxHumanLegShares";

/**
 * The seated knee exposes individual donor facets across the patella.
 * Diffuse the shin's share of the knee turn on the wearer's own surface.
 * Keep the donor's twist distribution inside each segment and the original
 * combined influence, including where the thigh overlaps the pelvis.
 */
export function relaxHumanKneeWeights(
  binding: IHumanBodyWeightBinding,
  slots: ArrayLike<number>,
  weights: number[],
): void {
  function groups(side: "left" | "right"): number[] {
    return binding.palette.map((name) =>
      name.startsWith(`${side}UpperLeg`) ? -1 : name.startsWith(`${side}LowerLeg`) ? 1 : 0);
  }
  relaxHumanLegShares(binding, slots, weights, groups("right"), groups("left"));
}
