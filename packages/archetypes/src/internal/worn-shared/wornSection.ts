import type { IAutoMovieModelDeclaration, IAutoMovieVector3 } from "@automovie/interface";

import type { WornAmount } from "./WornAmount";
import { wornAdd } from "./wornAdd";
import { wornScale } from "./wornScale";
import { wornSub } from "./wornSub";

/**
 * A rectangle with cut corners in a horizontal plane, centred on the Y axis,
 * as one loft section.
 *
 * @param y Height of the section.
 * @param halfWidth Half of its size along X.
 * @param halfDepth Half of its size along Z.
 * @param chamfer Length cut from each corner, at most both halves.
 * @returns Its eight corners in order round it.
 */
export function wornSection<Dimension extends string>(
  y: WornAmount<Dimension>,
  halfWidth: WornAmount<Dimension>,
  halfDepth: WornAmount<Dimension>,
  chamfer: WornAmount<Dimension>,
): readonly IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, Dimension>[] {
  const west = wornScale(-1, halfWidth);
  const south = wornScale(-1, halfDepth);
  const innerWest = wornAdd(west, chamfer);
  const innerSouth = wornAdd(south, chamfer);
  const innerEast = wornSub(halfWidth, chamfer);
  const innerNorth = wornSub(halfDepth, chamfer);
  return [
    { x: innerWest, y, z: south },
    { x: innerEast, y, z: south },
    { x: halfWidth, y, z: innerSouth },
    { x: halfWidth, y, z: innerNorth },
    { x: innerEast, y, z: halfDepth },
    { x: innerWest, y, z: halfDepth },
    { x: west, y, z: innerNorth },
    { x: west, y, z: innerSouth },
  ];
}
