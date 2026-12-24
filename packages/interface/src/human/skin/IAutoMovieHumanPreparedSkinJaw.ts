/**
 * The jaw of a prepared skin: how an opening in millimetres turns its joint, and
 * how far it goes to a side and forward.
 *
 * The edges of the central incisors turn on circles about the joint. The last
 * three numbers state those circles, so that a distance and an angle convert
 * without the teeth.
 */
export interface IAutoMovieHumanPreparedSkinJaw {
  /**
   * Distance from the joint's axis to the middle of the lower central edges, millimetres.
   *
   * @exclusiveMinimum 0
   */
  reach: number;

  /**
   * Way of the lower incisors to either side at full weight, millimetres.
   *
   * @minimum 0
   */
  lateral: number;

  /**
   * Way of the lower incisors forward at full weight, millimetres.
   *
   * @minimum 0
   */
  protrusion: number;

  /**
   * Straight distance between the upper and the lower edges at rest, millimetres.
   *
   * @minimum 0
   */
  neutral: number;

  /**
   * The same distance at the widest opening, millimetres.
   *
   * @exclusiveMinimum 0
   */
  maximum: number;

  /**
   * Way of the lower edges from rest to the widest opening, millimetres.
   *
   * @exclusiveMinimum 0
   */
  travel: number;

  /**
   * Turn of the joint at the widest opening, degrees.
   *
   * @exclusiveMinimum 0
   * @maximum 90
   */
  flexionLimit: number;

  /** Angle from the upper to the lower edges about the joint at rest, radians. */
  phase: number;

  /**
   * Least distance between the two circles, millimetres.
   *
   * @minimum 0
   */
  minimumDistance: number;

  /**
   * Twice the geometric mean of the two radii, millimetres.
   *
   * @exclusiveMinimum 0
   */
  diameter: number;
}
