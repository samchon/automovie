/*
 * Companion types of physicalShapeContactManifold.
 */

/*
 * A point in the contact plane.
 */
export interface IFlat {
  /*
   * Coordinate along the plane's first axis, metres.
   */
  x: number;

  /*
   * Coordinate along the plane's second axis, metres.
   */
  y: number;
}
