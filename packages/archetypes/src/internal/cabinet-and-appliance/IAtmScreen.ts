/**
 * An ATM touchscreen's placement and size, millimetres.
 */
export interface IAtmScreen {
  /**
   * Height above the base.
   */
  height: number;

  /**
   * Depth from the shelf's front.
   */
  depth: number;

  /**
   * The diagonal.
   */
  size: number;
}
