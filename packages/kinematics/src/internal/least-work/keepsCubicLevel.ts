import {
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

/**
 * A closed bound holds at both ends and in each open component between distinct roots.
 *
 * Constant cubics, exact starting-endpoint violations, monotone linear cubics, and cubics whose
 * Bernstein convex hull lies strictly on the safe side (with IEEE-754 backward error margin)
 * are decided directly without exact BigInt root isolation.
 */
export function keepsCubicLevel(
  values: Float64Array,
  seconds: number,
  level: number,
  side: "least" | "most",
): boolean {
  const c0: number = values[0]!;
  const c1: number = values[1]!;
  const c2: number = values[2]!;
  const c3: number = values[3]!;
  const { overflowsBinary64 } = AutoMovieGeometryMath;
  // Differentiation and duration subtraction can overflow before isolation.
  if (
    overflowsBinary64(c0) ||
    overflowsBinary64(c1) ||
    overflowsBinary64(c2) ||
    overflowsBinary64(c3) ||
    overflowsBinary64(seconds)
  )
    return false;
  const isLeast: boolean = side === "least";
  if (c1 === 0 && c2 === 0 && c3 === 0)
    return isLeast ? c0 >= level : c0 <= level;
  if (isLeast ? c0 < level : c0 > level) return false;
  if (seconds >= 0) {
    if (c2 === 0 && c3 === 0) {
      if (isLeast && c1 >= 0) return true;
      if (!isLeast && c1 <= 0) return true;
    }
    const t1: number = c1 * seconds;
    const t2: number = c2 * seconds * seconds;
    const t3: number = c3 * seconds * seconds * seconds;
    const mag: number =
      Math.abs(c0) +
      Math.abs(t1) +
      Math.abs(t2) +
      Math.abs(t3) +
      Math.abs(level);
    if (!overflowsBinary64(mag)) {
      const pad: number = 32 * Number.EPSILON * mag;
      const b1: number = c0 + t1 / 3;
      const b2: number = c0 + (2 * t1 + t2) / 3;
      const b3: number = c0 + t1 + t2 + t3;
      if (isLeast) {
        if (Math.min(c0, b1, b2, b3) > level + pad) return true;
        if (b3 < level - pad) return false;
      } else {
        if (Math.max(c0, b1, b2, b3) < level - pad) return true;
        if (b3 > level + pad) return false;
      }
    }
  }
  const roots: AutoMovieGeometryExactPolynomialsOperations.IGridRoots = AutoMovieGeometryExactPolynomialsOperations.encloseCubicLevel(values, seconds, level);
  const direction: number = isLeast ? 1 : -1;
  return roots.atStart * direction >= 0 &&
    roots.atEnd * direction >= 0 &&
    roots.afterStart * direction >= 0 &&
    roots.interior.every((root) => root.count === 1 && root.after * direction >= 0);
}
