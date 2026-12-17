/**
 * An object of known length lying in the person's image plane, upright or
 * level and at the person's distance, which gives its photo a scale.
 */
export interface IAutoMovieRecoveryHumanPhotoReference {
  /**
   * The object's true length, millimetres.
   *
   * @exclusiveMinimum 0
   */
  length: number;

  /**
   * The object's length on the photo, pixels.
   *
   * @exclusiveMinimum 0
   */
  pixels: number;
}
