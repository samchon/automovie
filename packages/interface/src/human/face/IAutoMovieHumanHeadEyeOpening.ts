/** One eye's opening, calibration millimetres. */
export interface IAutoMovieHumanHeadEyeOpening {
  /** Distance of the fissure's centre from the midline. */
  place: number;

  /** Length of the margin, endocanthion to exocanthion in 3D. */
  length: number;

  /** Height of the margin. */
  height: number;

  /** Half the intercanthal width: the endocanthion's distance from the midline. */
  inner: number;

  /**
   * Half-span of the margin's lateral harmonic, solved so the canthi stand the
   * length apart.
   */
  span: number;

  /** Medial and lateral phases in radians on this side's planned lid margin. */
  canthalPhases?: readonly [number, number];

  /** Vertical harmonic scale in mm that realizes the requested opening at the pupil. */
  verticalSpan?: number;

  /** The two phases in radians where the margin crosses the pupil's vertical plane. */
  pupilPhases?: readonly [number, number];

  /** Globe axis height in the head's +Y frame, in calibration millimetres. */
  pupilHeight: number;
}
