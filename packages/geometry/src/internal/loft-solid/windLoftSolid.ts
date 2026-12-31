import type { ILoftComposition } from "./ILoftComposition";
import { boundLoftSolid } from "./boundLoftSolid";
import { crossLoftSolid } from "./crossLoftSolid";
import { sumLoftSolidAngles } from "./sumLoftSolidAngles";

/**
 * Winding number of a part's own solid at a point in its own coordinates. It
 * is above zero inside. A loft that folds over itself keeps one definite inside.
 */
export function windLoftSolid(
  { solid, root, middle, middleClear, leaves, reach }: Pick<ILoftComposition.IPart, "solid" | "root" | "middle" | "middleClear" | "leaves" | "reach">,
  x: number,
  y: number,
  z: number,
): number {
  if (root === null) return 1;
  if (boundLoftSolid(solid, 0, x, y, z) > 0) return 0;
  if (middle) {
    const dx: number = x - middle.x;
    const dy: number = y - middle.y;
    const dz: number = z - middle.z;
    const d2: number = dx * dx + dy * dy + dz * dz;
    const mc: number = middleClear ?? 0;
    const mc2: number = mc * mc;
    if (mc > 0 && mc2 < Infinity && d2 < mc2 * (1 - 1e-12)) return middle.turns;
    let useLeaves: Int32Array | undefined;
    if (leaves !== undefined && reach !== undefined && d2 <= reach * reach) {
      useLeaves = leaves;
    }
    // Every passage through the surface changes the number by one.
    return middle.turns -
      crossLoftSolid(solid, root, middle.x, middle.y, middle.z, x, y, z, useLeaves);
  }
  return 0 + Math.round(sumLoftSolidAngles(solid, x, y, z) / (4 * Math.PI));
}
