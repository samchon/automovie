/*
 * Boundary curve where two fixed-normal planes intersect across the span.
 */
export interface IAutoMovieSupportLoftCurve64 {
  /*
   * Ascending support-plane registry ordinals.
   */
  pair: [number, number];

  /*
   * Signed determinant of the two dimensionless unit XZ normal rows.
   */
  determinant: number;

  /*
   * Four cubic Bernstein X coefficients in metres, over local phase [0, 1].
   */
  x: number[];

  /*
   * Four cubic Bernstein Z coefficients in metres, over local phase [0, 1].
   */
  z: number[];
}
