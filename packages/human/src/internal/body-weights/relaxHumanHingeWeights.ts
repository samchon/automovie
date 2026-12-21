import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import { relaxHumanLimbShares } from "./relaxHumanLimbShares";

/**
 * Deep flexion exposes individual donor facets across the elbow and knee.
 * Diffuse the forearm or shin share of the turn on the wearer's surface.
 * Keep the donor's twist distribution inside each segment and the original
 * combined influence, including where the thigh overlaps the pelvis.
 */
export function relaxHumanHingeWeights(
  binding: IHumanBodyWeightBinding,
  slots: ArrayLike<number>,
  weights: number[],
  limb: "Arm" | "Leg",
): void {
  function groups(side: "left" | "right"): number[] {
    return binding.palette.map((name) =>
      name.startsWith(`${side}Upper${limb}`) ? -1 : name.startsWith(`${side}Lower${limb}`) ? 1 : 0);
  }
  relaxHumanLimbShares(binding, slots, weights, groups("right"), groups("left"));
}
