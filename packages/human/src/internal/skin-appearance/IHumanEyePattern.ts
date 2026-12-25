/** What the drawing of one eye departs in from another, beside its colour and its seed. */
export interface IHumanEyePattern {
  /** Fibres around the iris. */
  readonly fibers: number;

  /** Contrast of the fibres. */
  readonly contrast: number;

  /** Strength of the coloured ring around the pupil, zero to one. */
  readonly ring: number;

  /** Width of the dark edge of the iris, iris radii. */
  readonly limbalWidth: number;

  /** Darkness of that edge, zero to one. */
  readonly limbalDarkness: number;

  /** Vessels that start around the globe. */
  readonly vessels: number;

  /** Blood in the white over that of a rested eye. Zero shows no vessel. */
  readonly redness: number;
}
