/*
 * Adjacent station ordinals and their active polygon subdivision.
 */
export interface IAutoMovieSupportLoftInterval64 {
  /*
   * Lower zero-based station ordinal.
   */
  before: number;

  /*
   * Upper station ordinal, equal to before + 1.
   */
  after: number;

  /*
   * Boundary curve keys in cyclic vertex order.
   */
  pairs: string[];

  /*
   * Supporting plane ordinal for each edge from a pair to its successor.
   */
  faces: number[];

  /*
   * Axial subdivisions required by the endpoint-curve chord bound.
   */
  segments: number;
}
