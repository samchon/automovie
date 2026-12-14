/**
 * Uniform starting grid and the measured endpoint angle bound in radians.
 */
export interface IAirborneShapeKnotGrid {
  readonly start: number;
  readonly end: number;
  readonly intervals: number;
  readonly turn: number;
}
