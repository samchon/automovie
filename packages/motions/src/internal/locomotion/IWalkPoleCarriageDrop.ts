/**
 * The lowering of a carried prop to a plant.
 */
export interface IWalkPoleCarriageDrop {
  /**
   * The walk's second the cut falls at.
   */
  time: number;

  /**
   * The elevation by the cut, degrees: the plant's, below the horizontal.
   */
  elevation: number;
}
