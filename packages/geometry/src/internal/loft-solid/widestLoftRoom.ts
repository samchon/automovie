import { LOFT_ROOM } from "./LOFT_ROOM";
import { resolveLoftBlendDetail } from "./resolveLoftBlendDetail";

/**
 * Widest gap between skins facing each other that the children of a union or a difference
 * fill, from the coarsest cell within each child.
 *
 * Each child after the first joins what the ones before it make, over the finer cells of both.
 */
export function widestLoftRoom(
  coarsest: readonly number[],
  detail?: number,
): number {
  let cell: number = 0;
  for (let i: number = 1; i < coarsest.length; ++i) cell = Math.max(cell, coarsest[i]!);
  return 2 * LOFT_ROOM * resolveLoftBlendDetail(detail, cell);
}
