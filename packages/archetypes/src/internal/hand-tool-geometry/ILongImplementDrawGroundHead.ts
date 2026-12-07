/**
 * A ground implement's head block.
 */
export interface ILongImplementDrawGroundHead {
  /**
   * Across the head, metres.
   */
  width: number;

  /**
   * Up the head, metres.
   */
  height: number;

  /**
   * Front to back, metres.
   */
  depth: number;

  /**
   * The finish colour.
   */
  color: string;

  /**
   * The density relative to the shaft.
   */
  density: number;
}
