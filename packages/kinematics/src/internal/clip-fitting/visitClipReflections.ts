import {
  AutoMovieGeometryBinary64Operations as Binary,
  AutoMovieGeometryExactPolynomialsOperations as Exact,
  AutoMovieGeometryMath as M,
} from "@automovie/geometry";
import type { IAutoMovieTrack } from "@automovie/interface";

/**
 * Scales change the rigid frame when their sign changes. Partition at
 * every root of the component, even if both keys have the same sign.
 * A zero itself belongs to the nonnegative branch.
 */
export function visitClipReflections(
  { times, values, interpolation }: IAutoMovieTrack,
  duration: number,
  tolerance: number,
  visit: (before: number, after: number) => void,
  uncertain?: () => void,
): void {
  const cubic = interpolation === "cubicspline";
  const stride = cubic ? 9 : 3;
  for (let key = 1; key < times.length; ++key) {
    const start = times[key - 1]!;
    const end = times[key]!;
    if (start >= duration || end <= 0) continue;
    const h = end - start;
    for (let axis = 0; axis < 3; ++axis) {
      const i = stride * (key - 1) + (cubic ? 3 : 0) + axis;
      const a = values[i]!;
      const b = values[i + stride]!;
      const left = cubic ? values[i + 3]! : 0;
      const right = cubic ? values[i + 6]! : 0;
      // All four Bernstein controls are on the same side.
      if ((a >= 0 && b >= 0 && left >= 0 && right <= 0) ||
          (a < 0 && b < 0 && left <= 0 && right >= 0)) continue;
      const d = b - a;
      const l = h * left;
      const r = h * right;
      // Do not form differences of overflowing tangent products.
      if ([d, l, r, 3 * d, 2 * l].some(M.overflowsBinary64)) {
        uncertain?.();
        continue;
      }
      const c = cubic ? Float64Array.of(a, l, 3 * d - 2 * l - r, -2 * d + l + r)
        : Float64Array.of(a, d, 0, 0);
      if (c.some(M.overflowsBinary64)) {
        uncertain?.();
        continue;
      }
      // Sturm counts certify the supplied coefficients. Report any
      // rounding in their conversion from the native Hermite data.
      const sign = Binary.binary64SumProductsSign;
      if (sign([[b], [-a], [-d]]) !== 0 || (cubic && (
        sign([[end], [-start], [-h]]) !== 0 || sign([[h, left], [-l]]) !== 0 ||
        sign([[h, right], [-r]]) !== 0 || sign([[3, d], [-2, l], [-r], [-c[2]!]]) !== 0 ||
        sign([[-2, d], [l], [r], [-c[3]!]]) !== 0))) uncertain?.();
      const roots = Exact.encloseCubicLevel(c, 1, 0);
      const at = (u: number) => u === 0 ? start : u === 1 ? end : start + h * u;
      const cut = (lo: number, hi: number) => {
        if (hi < 0 || lo > duration) return;
        const before = Math.max(0, lo);
        const after = Math.min(duration, hi);
        if (after <= before || after - before > tolerance) uncertain?.();
        if (after > before) visit(before, after);
      };
      let previous = start;
      let negative = roots.afterStart < 0;
      const width = tolerance / 4;
      if (negative !== (a < 0))
        cut(start, start + Math.min(width, (at(roots.interior[0]?.start ?? 1) - start) / 4));
      for (const [j, root] of roots.interior.entries()) {
        const lo = at(root.start);
        const hi = at(root.end);
        const next = at(roots.interior[j + 1]?.start ?? 1);
        const before = lo - Math.min(width, (lo - previous) / 4);
        const after = hi + Math.min(width, (next - hi) / 4);
        if (root.count > 1) uncertain?.();
        if (negative !== (root.after < 0)) cut(before, after);
        else if (negative) {
          if (lo !== hi) uncertain?.();
          cut(before, lo);
          cut(lo, after);
        }
        negative = root.after < 0;
        previous = hi;
      }
      if (negative !== (b < 0)) cut(end - Math.min(width, (end - previous) / 4), end);
    }
  }
}
