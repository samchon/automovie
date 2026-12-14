/*
 * The hull and summed thickness of layers sharing one role.
 */
export interface IRoleSpan {
  /*
   * Least signed layer endpoint.
   */
  min: number;

  /*
   * Greatest signed layer endpoint.
   */
  max: number;

  /*
   * Sum of matching layer thicknesses.
   */
  thickness: number;
}
