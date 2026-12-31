import type { AutoMovieArchetypeSkirt } from "../../../../../templates/garments/AutoMovieArchetypeSkirt";
import { PENELOPE_RAISE } from "../garment-pattern/PENELOPE_RAISE";

/**
 * Default proportions of a fitted skirt: back hip-to-waist rise ratio (1.05), waist side
 * corner raise, and chord-fraction starting guesses for the side curves above and below
 * the hip.
 */
export const SKIRT_BLOCK: AutoMovieArchetypeSkirt.IBlock = {
  back: 1.05,
  raise: PENELOPE_RAISE,
  side: { above: 0.5, below: 0.75 },
};
