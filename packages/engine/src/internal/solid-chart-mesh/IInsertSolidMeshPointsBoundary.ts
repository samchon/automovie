/*
 * One directed cavity edge in the inserted point's period cover.
 */
export interface IInsertSolidMeshPointsBoundary {
  /*
   * First original vertex ID.
   */
  a: number;

  /*
   * Last original vertex ID.
   */
  b: number;

  /*
   * Period lift of the first endpoint relative to the new point.
   */
  first: number;

  /*
   * Period lift of the last endpoint relative to the new point.
   */
  last: number;
}
