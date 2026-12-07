/**
 * One fascia item's placement, in millimetres and clock hours.
 */
export interface IAtmItem {
  /**
   * Height above the base.
   */
  height: number;

  /**
   * Depth from the shelf's front.
   */
  depth: number;

  /**
   * Distance from the No. 5 key on the front elevation.
   */
  distance: number;

  /**
   * Clock position from the No. 5 key.
   */
  clock: number;
}
