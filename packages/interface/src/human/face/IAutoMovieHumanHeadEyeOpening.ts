/** One eye's opening in a straight gaze, calibration millimetres. */
export interface IAutoMovieHumanHeadEyeOpening {
  /** Distance of the endocanthion from the midline. */
  inner: number;

  /** Distance of the exocanthion from the midline. */
  outer: number;

  /** Height of the upper lid's margin over the pupil. */
  upper: number;

  /** Height of the lower lid's margin under the pupil. */
  lower: number;

  /** Height of the pupil, the globe's axis. */
  pupilHeight: number;
}
