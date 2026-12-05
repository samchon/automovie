/**
 * The correction at a second: the wanted line against the carried one.
 */
export interface ICorrection {
  /*
   * The turn about the vertical, degrees, positive toward the performer's
   * left.
   */
  yaw: number;

  /*
   * The rise, degrees, positive up.
   */
  pitch: number;
}
