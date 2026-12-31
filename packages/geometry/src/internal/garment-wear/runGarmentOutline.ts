import { GARMENT_LANES } from "./GARMENT_LANES";
import type { IGarmentOutline } from "./IGarmentOutline";

/** Way along an outline up to a lane, which may lie before the first or beyond the last. */
export function runGarmentOutline(
  { cumulative }: IGarmentOutline,
  lane: number,
): number {
  const turn: number = Math.floor(lane / GARMENT_LANES);
  return turn * cumulative[GARMENT_LANES]! +
    cumulative[lane -
    turn * GARMENT_LANES]!;
}
