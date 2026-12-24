import type { IAutoMovieMotionTrajectory as Trajectory } from "@automovie/interface";

// SciPy e29dcb65 scipy/interpolate/_cubic.py:248-307 and
// tests/test_polyint.py:549-570. Each coordinate keeps its own extrema.
export function pchipSlopes(
  points: readonly Trajectory.ISample[],
  axis: "x" | "y" | "z",
): number[] {
  const h: number[] = [];
  const slopes: number[] = [];
  for (let i: number = 1; i < points.length; ++i) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const dt: number = b.time - a.time;
    h.push(dt);
    slopes.push(((b[axis] ?? 0) - (a[axis] ?? 0)) / dt);
  }
  if (slopes.length === 1) return [slopes[0]!, slopes[0]!];
  function boundary(i: number, j: number): number {
    const a: number = slopes[i]!;
    const b: number = slopes[j]!;
    const d: number = a + (a - b) * (h[i]! / (h[i]! + h[j]!));
    if (Math.sign(d) !== Math.sign(a)) return 0;
    return Math.sign(a) !== Math.sign(b) && Math.abs(d) > Math.abs(3 * a)
      ? 3 * a
      : d;
  }
  const result: number[] = [boundary(0, 1)];
  for (let i: number = 1; i < slopes.length; ++i) {
    const a: number = slopes[i - 1]!;
    const b: number = slopes[i]!;
    const u: number = 2 * h[i]! + h[i - 1]!;
    const v: number = h[i]! + 2 * h[i - 1]!;
    result.push(
      a === 0 || Math.sign(a) !== Math.sign(b) ? 0 : (u + v) / (u / a + v / b),
    );
  }
  result.push(boundary(slopes.length - 1, slopes.length - 2));
  return result;
}
