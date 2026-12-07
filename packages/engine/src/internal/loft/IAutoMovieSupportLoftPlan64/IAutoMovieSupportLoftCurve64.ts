/** Boundary curve where two fixed-normal planes intersect across a span. */
export interface IAutoMovieSupportLoftCurve64 {
  /** Ascending support-plane registry ordinals. */
  pair: [number, number];

  /** Signed determinant of the two unit XZ normal rows. */
  determinant: number;

  /** Four cubic Bernstein X coefficients in metres, over phase [0, 1]. */
  x: number[];

  /** Four cubic Bernstein Z coefficients in metres, over phase [0, 1]. */
  z: number[];
}
