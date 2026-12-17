/**
 * Build as four independent offsets, each zero at the population mean.
 *
 * Adiposity and muscularity stay separate because body mass index mixes fat and
 * lean mass: a muscular person and a fat person of equal index differ in where
 * volume sits and in muscle relief.
 */
export interface IAutoMovieHumanBuildTraits {
  /**
   * Body fat: positive is fatter, negative leaner.
   *
   * @minimum -1
   * @maximum 1
   */
  adiposity: number;

  /**
   * Lean mass: positive is more muscular, negative less.
   *
   * @minimum -1
   * @maximum 1
   */
  muscularity: number;

  /**
   * Skeletal frame: positive is a narrower frame with longer limbs for the
   * stature, negative a broader, shorter-limbed frame.
   *
   * @minimum -1
   * @maximum 1
   */
  slimness: number;

  /**
   * Facial neoteny: positive moves the face toward child-like proportions (a
   * vault large relative to the face, larger eyes relative to the face, a
   * shorter nose, a smaller mouth), negative toward a more mature face.
   *
   * @minimum -1
   * @maximum 1
   */
  cuteness: number;
}
