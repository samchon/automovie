/**
 * Conservative Bernstein convex-hull bounds of a scalar cubic piece over `[0, seconds]`.
 */
export interface ICubicHullBounds {
  /** Lower bound on the cubic value across `[0, seconds]`. */
  readonly min: number;

  /** Upper bound on the cubic value across `[0, seconds]`. */
  readonly max: number;

  /** Upper bound on the absolute first derivative `|dp/du|` across `[0, seconds]`. */
  readonly maxAbsRate: number;
}
