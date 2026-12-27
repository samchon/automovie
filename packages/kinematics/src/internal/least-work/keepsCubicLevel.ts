import {
  AutoMovieGeometryExactPolynomialsOperations as Polynomial,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

/** A closed bound holds at both ends and in each open component between distinct roots. */
export function keepsCubicLevel(
  values: Float64Array,
  seconds: number,
  level: number,
  side: "least" | "most",
): boolean {
  // Differentiation and duration subtraction can overflow before isolation.
  if (values.some(AutoMovieGeometryMath.overflowsBinary64) ||
    AutoMovieGeometryMath.overflowsBinary64(seconds)) return false;
  const roots: Polynomial.IGridRoots = Polynomial.encloseCubicLevel(values, seconds, level);
  const direction: number = side === "least" ? 1 : -1;
  return roots.atStart * direction >= 0 &&
    roots.atEnd * direction >= 0 &&
    roots.afterStart * direction >= 0 &&
    roots.interior.every((root) => root.count === 1 && root.after * direction >= 0);
}
