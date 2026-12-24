import type { ILoftComposition } from "./ILoftComposition";
import { boundLoftSolid } from "./boundLoftSolid";
import { crossLoftSolid } from "./crossLoftSolid";
import { sumLoftSolidAngles } from "./sumLoftSolidAngles";

/**
 * Winding number of a part's own solid, before its reflection, at a point. It
 * is above zero inside. A loft that folds over itself keeps one definite inside.
 */
export function windLoftSolid(
  { solid, root, middle }: Pick<ILoftComposition.IPart, "solid" | "root" | "middle">, x: number, y: number, z: number,
): number {
  if (root === null) return 1;
  if (boundLoftSolid(solid, 0, x, y, z) > 0) return 0;
  // Every passage through the surface changes the number by one.
  return middle
    ? middle.turns - crossLoftSolid(solid, root, middle.x, middle.y, middle.z, x, y, z)
    : 0 + Math.round(sumLoftSolidAngles(solid, x, y, z) / (4 * Math.PI));
}
