/**
 * The pawing stroke's authored shape.
 */
export interface IEquinePawShape {
  /**
   * Metres ahead of the hoof's place a stroke reaches.
   */
  reach: number;

  /**
   * Metres behind it a stroke scrapes to.
   */
  drag: number;

  /**
   * Metres a stroke's swing rises.
   */
  lift: number;

  /**
   * Metres the trunk settles while pawing.
   */
  settle: number;
}
