/** How leaves stand off the twig that bears them. */
export interface IAutoMoviePlantingLeafAttachment {
  /**
   * Angle about the twig from one leaf to the next, degrees, counterclockwise
   * seen from the twig's tip: 180 sets leaves in two rows and about 137.5 in a
   * spiral. The roll jitter adds to it.
   *
   * @minimum 0
   * @maximum 360
   */
  divergenceDeg: number;

  /**
   * Distance from the twig's surface to the blade's base, metres.
   *
   * @minimum 0
   */
  petiole: number;

  /**
   * Angle between the twig's growth axis and the blade from base to tip,
   * degrees: 0 lies along the twig and 90 stands square to it.
   *
   * @minimum 0
   * @maximum 180
   */
  insertionDeg: number;
}
