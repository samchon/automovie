import type { IHumanFitFloorVector } from "../IHumanFitFloorVector";

/**
 * The same ordered arithmetic mean of corners previously read independently for
 * every edge.
 */
export function mean(
  outline: readonly IHumanFitFloorVector[],
): IHumanFitFloorVector {
  let x: number = 0;
  let z: number = 0;
  for (const p of outline) {
    x += p.x / outline.length;
    z += p.z / outline.length;
  }
  return { x, z };
}
