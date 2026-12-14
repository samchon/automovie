/*
 * One eye's four gaze channels, by their places among the gaze channels.
 */
export interface IEyeChannels {
  /*
   * Turns the eye up.
   */
  up: number;

  /*
   * Turns the eye down.
   */
  down: number;

  /*
   * Turns the eye toward the nose.
   */
  in: number;

  /*
   * Turns the eye away from the nose.
   */
  out: number;
}
