import type { IPlacedGarmentSolids } from "./IPlacedGarmentSolids";
import { prepareGarmentSolids } from "./prepareGarmentSolids";

/** Put the solids of a garment on its cloth once, as parts of a model. */
export function placeGarmentSolids(
  layer: string,
  cut: Parameters<typeof prepareGarmentSolids>[1],
  positions: ArrayLike<number>,
  fastened?: readonly string[],
): IPlacedGarmentSolids {
  return prepareGarmentSolids(layer, cut)(positions, fastened);
}
