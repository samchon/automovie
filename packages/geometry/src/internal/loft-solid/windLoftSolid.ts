import type { ILoftComposition } from "./ILoftComposition";
import { boundLoftSolid } from "./boundLoftSolid";
import { crossLoftSolid } from "./crossLoftSolid";
import { sumLoftSolidAngles } from "./sumLoftSolidAngles";

/**
 * Winding number of a part's own solid at a point in its own coordinates. It
 * is above zero inside. A loft that folds over itself keeps one definite inside.
 */
export function windLoftSolid(
  { solid, root, middle, leaves, reach }: Pick<ILoftComposition.IPart, "solid" | "root" | "middle" | "leaves" | "reach">,
  x: number,
  y: number,
  z: number,
): number {
  if (root === null) return 1;
  if (boundLoftSolid(solid, 0, x, y, z) > 0) return 0;
  if (middle) {
    const useLeaves: Int32Array | undefined =
      leaves !== undefined &&
      reach !== undefined &&
      (x - middle.x) ** 2 + (y - middle.y) ** 2 + (z - middle.z) ** 2 <= reach * reach
        ? leaves
        : undefined;
    // Every passage through the surface changes the number by one.
    return middle.turns - crossLoftSolid(solid, root, middle.x, middle.y, middle.z, x, y, z, useLeaves);
  }
  return 0 + Math.round(sumLoftSolidAngles(solid, x, y, z) / (4 * Math.PI));
}
