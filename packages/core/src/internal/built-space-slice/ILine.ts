/**
 * One plan half-plane `a x + b z <= e`, with its boundary line parametrized by
 * arc length from the foot of the origin's perpendicular.
 */
export interface ILine {
  /**
   * The normal's X component.
   */
  a: number;

  /**
   * The normal's Z component.
   */
  b: number;

  /**
   * The right-hand side at the cut height.
   */
  e: number;

  /**
   * The line's point nearest the origin.
   */
  x0: number;

  /**
   * The line's point nearest the origin.
   */
  z0: number;

  /**
   * Unit direction along the line, X.
   */
  dx: number;

  /**
   * Unit direction along the line, Z.
   */
  dz: number;
}
