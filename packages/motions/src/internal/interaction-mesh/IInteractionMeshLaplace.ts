/**
 * One unchanged Cartesian Laplacian row and its reference coordinate.
 */
export interface IInteractionMeshLaplace {
  /**
   * Which global coordinates the row reads.
   */
  index: readonly number[];

  /**
   * Linear coefficients in those coordinates.
   */
  coef: readonly number[];

  /**
   * The reader of the row's coordinate.
   */
  read: (x: Float64Array) => number;

  /**
   * Reference differential coordinate, metres.
   */
  goal: number;
}
