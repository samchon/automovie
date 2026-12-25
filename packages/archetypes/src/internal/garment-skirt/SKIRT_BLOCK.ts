import type { AutoMovieArchetypeSkirt as Skirt } from "../../models/garment/AutoMovieArchetypeSkirt";
import { PENELOPE_RAISE } from "../garment-pattern/PENELOPE_RAISE";

/**
 * The proportions of a fitted skirt.
 *
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): the defaults
 *   of its fitted skirt, with the longer hip line of the back, and the guesses that start
 *   the curves of the side
 */
export const SKIRT_BLOCK: Skirt.IBlock = {
  back: 1.05,
  raise: PENELOPE_RAISE,
  side: { above: 0.5, below: 0.75 },
};
