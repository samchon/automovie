/**
 * Tongue position as weights of its controls, each signed where two controls
 * move the tongue in opposite directions.
 *
 * The Human moves its tongue helpers by each control's motion at full weight,
 * scaled by the weight and summed, so 0 is the resting tongue and 1 the
 * control's full motion. The sum stops where the tongue meets the floor of the
 * mouth.
 */
export interface IAutoMovieHumanTonguePose {
  /**
   * The whole tongue slid forward past the incisors at 1, or drawn back at -1.
   *
   * @minimum -1
   * @maximum 1
   */
  protrusion?: number;

  /**
   * The dorsum raised toward the palate at 1, or lowered to the floor of the
   * mouth at -1.
   *
   * @minimum -1
   * @maximum 1
   */
  height?: number;

  /**
   * The whole tongue turned toward the person's left at 1, or right at -1.
   *
   * @minimum -1
   * @maximum 1
   */
  lateral?: number;

  /**
   * The tongue put out of an open mouth and swung toward the person's left at 1,
   * or right at -1. The tip of an adult's tongue then stands 42 mm to that side.
   *
   * It puts the tongue out by itself, and `protrusion` beside it adds to that.
   *
   * @minimum -1
   * @maximum 1
   */
  lateralProtrusion?: number;

  /**
   * The tip raised toward the alveolar ridge at 1, or lowered at -1.
   *
   * @minimum -1
   * @maximum 1
   */
  tipElevation?: number;

  /**
   * The tip turned toward the person's left at 1, or right at -1.
   *
   * @minimum -1
   * @maximum 1
   */
  tipLateral?: number;

  /**
   * The blade curled up and back at 1, or down and under at -1.
   *
   * @minimum -1
   * @maximum 1
   */
  curl?: number;

  /**
   * The tongue rolled about its long axis until the dorsum faces the person's
   * left at 1, or right at -1.
   *
   * @minimum -1
   * @maximum 1
   */
  roll?: number;

  /**
   * The margins spread at 1, or drawn together at -1.
   *
   * @minimum -1
   * @maximum 1
   */
  width?: number;

  /**
   * The dorsum pressed up against the palate at 1.
   *
   * @minimum 0
   * @maximum 1
   */
  press?: number;
}
