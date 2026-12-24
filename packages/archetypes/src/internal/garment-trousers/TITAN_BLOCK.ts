import type { AutoMovieArchetypeTrousers as Trousers } from "../../models/garment/AutoMovieArchetypeTrousers";
import { PENELOPE_RAISE } from "../garment-pattern/PENELOPE_RAISE";

/**
 * The proportions of a trouser block.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/titan/src/back.mjs`
 *   463-471: the defaults of its options.
 * @reference freesewing/freesewing `8a8de5a271` (MIT),
 *   `packages/models/src/neckstimate.mjs`: the waist to the hip bone, 125 over 250 mm of
 *   its women's body (lines 46 and 48). Its men's body has 130 over 270.
 */
export const TITAN_BLOCK: Trousers.IBlock = {
  /** Reach of the fork past the centre line that places the leg's axis, of the seat (`back.mjs` 114-117). */
  fork: 0.25,

  /** The leg's axis, from the outseam to the fork (`grainlinePosition`). */
  grainline: 0.45,

  /** The front's share of the leg's girth (`legBalance`, `back.mjs` 138-139). */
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
