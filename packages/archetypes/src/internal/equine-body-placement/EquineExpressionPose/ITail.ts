/**
 * The tail's raise and swing.
 */
export interface ITail {
  /*
   * Raise, degrees: positive lifts a tail that hangs back.
   */
  raise: number;

  /*
   * Swing, degrees, about the trunk's long axis.
   */
  swing: number;
}
