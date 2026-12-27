import type { IAutoMovieShapeWeight } from "@automovie/interface";

import { FACE_LID_SHARES } from "./FACE_LID_SHARES";
import type { IFaceColumn } from "./IFaceColumn";
import type { IFaceKey } from "./IFaceKey";
import { follow } from "./follow";
import { listOpenLids } from "./listOpenLids";

/**
 * Move the opening between the lids by every weight that closes or widens it.
 *
 * Each closing weight takes its share of the opening that the ones before it leave, as lids that
 * meet cannot pass one another. The opening is therefore the product of what each weight leaves
 * of it, and a blink ends every other act of the lids.
 *
 * @param side The side in the names of the weights.
 * @param shut The mark between closed lids.
 * @param wide The mark between lids that are drawn up as far as they go.
 */
export function listLidKeys(
  side: "Left" | "Right",
  shut: readonly IFaceColumn[],
  wide: readonly IFaceColumn[],
): readonly IFaceKey[] {
  const open: readonly IAutoMovieShapeWeight.IFactor[] = listOpenLids(side);
  return [
    ...Object.entries(FACE_LID_SHARES).map(([name, share], i): IFaceKey => ({
      name: `lids.${name}`,
      columns: shut,
      factors: [follow(`${name}${side}`, share), ...open.slice(0, i)],
    })),
    { name: "lids.eyeWide", columns: wide, factors: [follow(`eyeWide${side}`), ...open] },
  ];
}
