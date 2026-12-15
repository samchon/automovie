/**
 * Clavicle at the sternoclavicular joint and scapula on the thorax, degrees
 * (recalled, Neumann 2017). The acromioclavicular joint's small motions are
 * folded into the scapula's upward rotation.
 */
export interface IAutoMovieHumanShoulderGirdlePose {
  /**
   * Clavicle elevation of the lateral end 45, depression 10.
   *
   * Accepted range [-10, 45].
   */
  elevation?: number;

  /**
   * Scapular upward rotation (glenoid turned up) 60, downward rotation 10:
   * about a third of full arm elevation.
   *
   * Accepted range [-10, 60].
   */
  upwardRotation?: number;

  /**
   * Clavicle protraction (lateral end forward) 15, retraction 15.
   *
   * Accepted range [-15, 15].
   */
  protraction?: number;
}
