/*
 * One directed side of a triangle: the edge from `corner` to the next corner.
 */
export interface ILegalizeSolidMeshSide {
  /*
   * Triangle index.
   */
  triangle: number;
  /*
   * Corner the side leaves.
   */
  corner: number;
}
