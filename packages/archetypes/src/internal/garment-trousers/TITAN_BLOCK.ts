/**
 * The proportions of FreeSewing's trouser block, the defaults of its options:
 * `designs/titan/src/back.mjs` 463-471 of freesewing/freesewing `8a8de5a271`
 * (MIT, Joost De Cock), https://github.com/freesewing/freesewing.
 */
export const TITAN_BLOCK = {
  /** Reach of the fork past the centre line that places the leg's axis, of the seat (`back.mjs` 114-117). */
  fork: 0.25,

  /** The leg's axis, from the outseam to the fork (`grainlinePosition`). */
  grainline: 0.45,

  /** Each face's share of the leg's girth (`legBalance`, `back.mjs` 138-139). */
  leg: { front: 0.425, back: 0.575 },

  /** The seam down the centre from the waist to the fork. */
  centre: {
    /** `crotchSeamCurveStart`, `crotchSeamCurveBend` and `crotchSeamCurveAngle`. */
    front: { start: 0.8, bend: 0.8, angle: 25 },

    /** `crossSeamCurveStart`, `crossSeamCurveBend` and `crossSeamCurveAngle`. */
    back: { start: 0.85, bend: 0.65, angle: 12 },
  },
} as const;
