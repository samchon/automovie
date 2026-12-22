import { ellipsePerimeterRamanujan1 as perimeter } from "../internal/ellipse-atlas/ellipsePerimeterRamanujan1";

/** Shared ellipse operations. */
export namespace AutoMovieGeometryConicOperations {
  /**
   * Approximate the perimeter in the semi-axes' unit by Ramanujan's first formula.
   *
   * Both axes may be zero. A negative axis or an unrepresentable perimeter throws.
   */
  export function ellipsePerimeterRamanujan1(a: number, b: number): number {
    return perimeter(a, b);
  }
}
