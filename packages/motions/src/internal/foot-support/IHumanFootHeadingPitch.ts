/**
 * A foot's heading and toes-up pitch, degrees.
 */
export interface IHumanFootHeadingPitch {
  /**
   * Degrees about +Y.
   */
  heading: number;

  /**
   * Degrees about the foot's lateral axis, positive toes up.
   */
  pitch: number;
}
