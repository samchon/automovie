import type { TERRAINEntryItem } from "./TERRAINEntryItem";

/**
 * Terrain factors of the walking-energy equation (Pandolf, Givoni and Goldman
 * 1977, after Soule and Goldman 1972): loose sand 2.1 and a swampy bog, taken
 * for mud, 1.8. Soft snow's factor rises with depth; 1.3 a decimetre of sinking
 * is a provisional reading.
 */
export const TERRAIN: Readonly<Record<TERRAINEntryItem, number>> = {
  sand: 2.1,
  mud: 1.8,
};
