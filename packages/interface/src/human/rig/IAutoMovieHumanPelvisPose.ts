/**
 * Pelvis orientation from upright standing, degrees. The pelvis is the root, so
 * these turn the whole body; they are not joint ranges (the hips limit the
 * pelvis only relative to the thighs), and the bounds are a convention.
 */
export interface IAutoMovieHumanPelvisPose {
  /**
   * Sagittal tilt: positive anterior (top of the pelvis forward), negative
   * posterior.
   *
   * @minimum -90
   * @maximum 90
   */
  tilt?: number;

  /**
   * Frontal obliquity: positive raises the left iliac crest, negative the
   * right.
   *
   * @minimum -90
   * @maximum 90
   */
  obliquity?: number;

  /**
   * Transverse rotation: positive turns the front toward the person's left.
   *
   * @minimum -180
   * @maximum 180
   */
  rotation?: number;
}
