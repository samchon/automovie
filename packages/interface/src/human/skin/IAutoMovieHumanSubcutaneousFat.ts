/**
 * Thickness of the subcutaneous fat layer over each region of the body,
 * millimetres, from the skin's underside to the deep fascia, measured
 * uncompressed with the body at rest; both sides take the same values.
 *
 * The thickness of fat over a muscle affects how sharply its borders and
 * grooves show through the skin. Each value is a typical thickness for the
 * region's named site, not a minimum or maximum over it or a muscle-size
 * measurement.
 *
 * Static bounds are envelopes wider than any surveyed person: the largest trunk
 * skinfold among the 481 adults of Durnin and Womersley (1974, Br J Nutr
 * 32(1):77-97, Table 2) was 60 mm, a layer of about 30.
 */
export interface IAutoMovieHumanSubcutaneousFat {
  /**
   * Over the rectus abdominis, beside and below the navel.
   *
   * @minimum 0
   * @maximum 150
   */
  abdomen: number;

  /**
   * Over the external oblique, above the iliac crest at the side.
   *
   * @minimum 0
   * @maximum 150
   */
  flank: number;

  /**
   * Over the pectoralis major, above any breast.
   *
   * @minimum 0
   * @maximum 150
   */
  chest: number;

  /**
   * Over the back below the scapula.
   *
   * @minimum 0
   * @maximum 150
   */
  back: number;

  /**
   * Over the biceps brachii at mid upper arm.
   *
   * @minimum 0
   * @maximum 100
   */
  upperArmFront: number;

  /**
   * Over the triceps brachii at mid upper arm.
   *
   * @minimum 0
   * @maximum 100
   */
  upperArmBack: number;

  /**
   * Over the forearm's muscle bellies below the elbow.
   *
   * @minimum 0
   * @maximum 100
   */
  forearm: number;

  /**
   * Over the quadriceps at mid thigh.
   *
   * @minimum 0
   * @maximum 150
   */
  thighFront: number;

  /**
   * Over the hamstrings at mid thigh.
   *
   * @minimum 0
   * @maximum 150
   */
  thighBack: number;

  /**
   * Over the gastrocnemius at the calf's greatest girth.
   *
   * @minimum 0
   * @maximum 100
   */
  calf: number;
}
