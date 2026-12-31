export interface IOxBodyMeasures {
  /**
   * Ground to withers.
   */
  withers: number;

  /**
   * Chest circumference.
   */
  girth: number;

  /**
   * Reported body length; this article does not specify exact landmarks.
   */
  body: number;

  /**
   * Face length, not cleaned skull length.
   */
  head: number;

  /**
   * Forehead width.
   */
  headWidth: number;

  /**
   * Reported tail length.
   */
  tail: number;

  /**
   * External ear length.
   */
  ear: number;

  /**
   * Reported horn length, without a curvature measurement.
   */
  horn: number;
}
