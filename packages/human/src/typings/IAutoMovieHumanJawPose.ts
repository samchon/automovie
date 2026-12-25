/**
 * Mandibular pose in millimetres at the incisors. A registered skin checks
 * the person's observed limits. Polygon poses use an approximate hinge and
 * separate channel limits.
 */
export interface IAutoMovieHumanJawPose {
  /**
   * Travel from rest of the lower central edge midpoint, measured as a
   * chord in millimetres. A registered opening follows its own hinge arc.
   * Read absolute interincisal separation separately. Registered endpoints
   * cannot be combined without an observed joint trajectory.
   *
   * @minimum 0
   */
  opening?: number;

  /**
   * Forward displacement of the lower incisors from rest. The registered
   * endpoint or polygon channel determines the limit.
   *
   * @minimum 0
   */
  protrusion?: number;

  /**
   * Lateral excursion from the neutral lower midline, positive toward the person's left.
   * The registered endpoint or polygon channel determines the limit.
   */
  lateralExcursion?: number;
}
