import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import type { IFurnishBox } from "./IFurnishBox";
import { boundFurnishArea } from "./boundFurnishArea";
import { fillsFurnishBox } from "./fillsFurnishBox";

/**
 * What an area that stays free must keep to in a rectangular room, or null for a
 * room of another form.
 *
 * @param rings The room's outer ring, then its holes.
 */
export function describeFurnishBounds(
  rings: readonly (readonly IAutoMoviePlanarPoint[])[],
): string | null {
  if (rings.length !== 1 || !fillsFurnishBox(rings)) return null;
  const { minX, maxX, minZ, maxZ }: IFurnishBox = boundFurnishArea(rings[0]!);
  return `give it a positive width and depth with x from ${minX} to ${maxX} and z from ${minZ} to ${maxZ}, the useful room's bounds`;
}
