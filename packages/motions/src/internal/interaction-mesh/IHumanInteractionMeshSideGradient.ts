/**
 * The indexed gradient of one signed altitude.
 */
export interface IHumanInteractionMeshSideGradient {
  /**
   * The affine coordinate index of each entry.
   */
  index: readonly number[];

  /**
   * The derivative of the altitude at each coordinate.
   */
  coef: number[];
}
