/*
 * Equids' limb and back segments measured on the body's surface, by breed, and
 * the bone fractions an equid derives from them against the horse's.
 *
 * The measures are Brooks et al. 2010, Morphological variation in the horse:
 * defining complex traits of body size and shape, Animal Genetics 41 (Suppl.
 * 2):159, its protocol read at p. 160
 * (https://srvanderplas.github.io/stat-computing-r-python/data/bonus_horse_morphometric_dataset/Brooks_et_al-2010-Animal_Genetics.pdf);
 * each breed's means are computed from the paper's published per-animal rows,
 * in inches, converted at 2.54 cm
 * (https://raw.githubusercontent.com/srvanderplas/stat-computing-r-python/main/data/bonus_horse_morphometric_dataset/Brooks%20Sutter%20Horse%20Morphometrics.txt):
 * no paper prints these means. Each is the plain mean of the column over the
 * breed's rows, rounded to a millimetre. The forearm runs from the point of the
 * elbow to the back of the
 * knee, the cannons from the knee or the point of the hock to the ergot, the
 * gaskin from the stifle to the point of the hock, and the back from the
 * withers to the point of the croup; none is a bone's length, and neither the
 * humerus nor the femur is measured.
 */
/**
 * One breed's mean measures, centimetres, and its sample size.
 */
export interface IEquineSegmentsBreed {
  /**
   * How many animals of the breed the rows hold.
   */
  n: number;

  /**
   * The height at the withers.
   */
  withers: number;

  /**
   * The heart girth, directly behind the forelegs.
   */
  girth: number;

  /**
   * The withers to the point of the croup, straight across the back.
   */
  back: number;

  /**
   * The point of the elbow to the back of the knee.
   */
  forearm: number;

  /**
   * The back of the knee to the ergot.
   */
  foreCannon: number;

  /**
   * The fore pastern and hoof: the bottom of the fetlock to the coronet, and
   * the coronet to the bottom of the hoof.
   */
  foreDigit: number;

  /**
   * The stifle to the point of the hock.
   */
  gaskin: number;

  /**
   * The point of the hock to the ergot.
   */
  hindCannon: number;

  /**
   * The hind pastern and hoof.
   */
  hindDigit: number;
}
