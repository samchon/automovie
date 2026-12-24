import type { AutoMovieArchetypeSkirt as Skirt } from "../../models/garment/AutoMovieArchetypeSkirt";
import { PENELOPE_RAISE } from "../garment-pattern/PENELOPE_RAISE";

/**
 * The proportions of a fitted skirt.
 *
 * @reference maria-korosteleva/GarmentCode `d449629979` (MIT), `assets/garment_programs/skirt_paneled.py`,
 *   `FittedSkirtPanel`: 123, with the back's `hipline_ext` of 359, and the guesses with
 *   which 149-151 and 156-157 start the curves of the side.
 */
export const SKIRT_BLOCK: Skirt.IBlock = {
  back: 1.05,
  raise: PENELOPE_RAISE,
  side: { above: 0.5, below: 0.75 },
};
