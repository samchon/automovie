/**
 * The unit gradients at the corners of one lattice cell. The two digits of each
 * name give the corner's step from the cell along the first and second
 * coordinates.
 */
export interface INoiseCorners2 {
  /** The cell's index along the first coordinate. */
  readonly i: number;

  /** The cell's index along the second coordinate. */
  readonly j: number;

  readonly x00: number;
  readonly y00: number;
  readonly x10: number;
  readonly y10: number;
  readonly x01: number;
  readonly y01: number;
  readonly x11: number;
  readonly y11: number;
}
