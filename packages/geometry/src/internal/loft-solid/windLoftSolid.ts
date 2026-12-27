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
    let useLeaves: Int32Array | undefined;
    if (leaves !== undefined && reach !== undefined) {
      const dx: number = x - middle.x;
      const dy: number = y - middle.y;
      const dz: number = z - middle.z;
      if (dx * dx + dy * dy + dz * dz <= reach * reach) useLeaves = leaves;
    }
    // Every passage through the surface changes the number by one.
    return middle.turns -
      crossLoftSolid(solid, root, middle.x, middle.y, middle.z, x, y, z, useLeaves);
  }
  return 0 + Math.round(sumLoftSolidAngles(solid, x, y, z) / (4 * Math.PI));
}
