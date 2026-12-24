import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

// SciPy e29dcb6 scipy/interpolate/_polyint.py:334-390 and tests/test_polyint.py:175-194.
// Evaluate the Newton quadratic derivative at the final sample. Represented
// film times can have unequal spacings even with one requested step.
export function incomingVelocity(
  start: number, mid: number, end: number, a: Vector, b: Vector, c: Vector,
): Vector {
  function rate(first: number, middle: number, last: number): number {
    const incoming = (last - middle) / (end - mid);
    const previous = (middle - first) / (mid - start);
    return incoming + ((end - mid) / (end - start)) * (incoming - previous);
  }
  return {
    x: rate(a.x, b.x, c.x),
    y: rate(a.y, b.y, c.y),
    z: rate(a.z, b.z, c.z),
  };
}
