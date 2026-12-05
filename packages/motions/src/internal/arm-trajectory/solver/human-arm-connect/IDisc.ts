/**
 * A pair of coordinates whose domain is a disc about the origin.
 */
export interface IDisc {
  /**
   * The first coordinate's index.
   */
  x: number;

  /**
   * The second coordinate's index.
   */
  y: number;

  /**
   * The disc's radius, coordinate units.
   */
  radius: number;
}
