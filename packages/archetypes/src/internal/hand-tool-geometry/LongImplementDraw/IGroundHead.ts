/**
 * A ground implement's head block.
 */
export interface IGroundHead {
  /*
   * Across the head, metres.
   */
  width: number;

  /*
   * Up the head, metres.
   */
  height: number;

  /*
   * Front to back, metres.
   */
  depth: number;

  /*
   * The finish colour.
   */
  color: string;

  /*
   * The density relative to the shaft.
   */
  density: number;
}
