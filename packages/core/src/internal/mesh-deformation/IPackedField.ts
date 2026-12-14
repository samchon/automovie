/*
 * One field's vectors as XYZ arrays, read by index in the vertex loop.
 */
export interface IPackedField {
  /*
   * Ellipsoid centre in metres.
   */
  center: number[];

  /*
   * Positive ellipsoid semi-axes in metres.
   */
  radius: number[];

  /*
   * Translation at full weight, in metres.
   */
  displacement: number[];

  /*
   * Dimensionless per-axis stretch of the offset from the centre.
   */
  stretch: number[];
}
