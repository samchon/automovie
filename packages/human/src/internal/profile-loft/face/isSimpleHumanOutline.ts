import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** A spur can retrace its edge without changing either area or winding. */
export function isSimpleHumanOutline(row: readonly AutoMovieVector2Tuple[]): boolean {
  const n = row.length;
  for (let i = 0; i < n; ++i) {
    const a = row[i]!;
    const b = row[(i + 1) % n]!;
    const next = row[(i + 2) % n]!;
    if (AutoMovieGeometryMath.orient2d(a, b, next) === 0 &&
      (next[0] - b[0]) * (a[0] - b[0]) + (next[1] - b[1]) * (a[1] - b[1]) > 0)
      return false;
    const low = Math.min(a[0], b[0]);
    const high = Math.max(a[0], b[0]);
    const bottom = Math.min(a[1], b[1]);
    const top = Math.max(a[1], b[1]);
    for (let j = i + 2; j < (i === 0 ? n - 1 : n); ++j) {
      const c = row[j]!;
      const d = row[(j + 1) % n]!;
      if (Math.max(c[0], d[0]) < low || Math.min(c[0], d[0]) > high ||
        Math.max(c[1], d[1]) < bottom || Math.min(c[1], d[1]) > top) continue;
      if (Math.sign(AutoMovieGeometryMath.orient2d(a, b, c)) * Math.sign(AutoMovieGeometryMath.orient2d(a, b, d)) <= 0 &&
        Math.sign(AutoMovieGeometryMath.orient2d(c, d, a)) * Math.sign(AutoMovieGeometryMath.orient2d(c, d, b)) <= 0)
        return false;
    }
  }
  return true;
}
