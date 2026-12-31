import type { AutoMovieArchetypeTrousers } from "../../../../../templates/garments/AutoMovieArchetypeTrousers";
import { PENELOPE_RAISE } from "../garment-pattern/PENELOPE_RAISE";

/**
 * The proportions of a trouser block.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the defaults of the
 *   options of its trouser block, and the waist to the hip bone, 125 over 250 mm of its
 *   women's body. Its men's body has 130 over 270
 */
export const TITAN_BLOCK: AutoMovieArchetypeTrousers.IBlock = {
  /** Reach of the fork past the centre line that places the leg's axis, of the seat. */
  fork: 0.25,

  /** The leg's axis, from the outseam to the fork (`grainlinePosition`). */
  grainline: 0.45,

  /** The front's share of the leg's girth. */
  leg: 0.425,

  raise: PENELOPE_RAISE,
  hips: 125 / 250,

  /** The seam down the centre from the waist to the fork. */
  centre: {
    /** `crotchSeamCurveStart`, `crotchSeamCurveBend` and `crotchSeamCurveAngle`. */
    front: { start: 0.8, bend: 0.8, angle: 25 },

    /** `crossSeamCurveStart`, `crossSeamCurveBend` and `crossSeamCurveAngle`. */
    back: { start: 0.85, bend: 0.65, angle: 12 },
  },
};
