import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieTrack } from "@automovie/interface";

/**
 * Scales change the rigid frame when their sign changes. Partition at
 * every root of the component, even if both keys have the same sign.
 * Emit the one-sided signs at the event, never a finite transition.
 */
export function visitClipReflections(
  { times, values, interpolation }: IAutoMovieTrack,
  duration: number,
  tolerance: number,
  visit: (time: number, axis: number, before: boolean, after: boolean) => void,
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
      // Clear the denominator of each inner Bernstein control and
      // compare before rounding the duration or subtracting the keys.
      const sign = AutoMovieGeometryBinary64Operations.binary64SumProductsSign;
      const first = sign([[3, a], [end, left], [-start, left]]);
      const last = sign([[3, b], [start, right], [-end, right]]);
      if (first !== undefined && last !== undefined &&
          ((a >= 0 && b >= 0 && first >= 0 && last >= 0) ||
           (a < 0 && b < 0 && first <= 0 && last <= 0))) continue;
      const d = b - a;
      const l = h * left;
      const r = h * right;
      // Do not form differences of overflowing tangent products.
      if ([d, l, r, 3 * d, 2 * l].some(AutoMovieGeometryMath.overflowsBinary64)) {
        uncertain?.();
        continue;
      }
      const c = cubic ? Float64Array.of(a, l, 3 * d - 2 * l - r, -2 * d + l + r)
        : Float64Array.of(a, d, 0, 0);
      if (c.some(AutoMovieGeometryMath.overflowsBinary64)) {
        uncertain?.();
        continue;
      }
      // Sturm counts certify the supplied coefficients. Report any
      // rounding in their conversion from the native Hermite data.
      if (sign([[b], [-a], [-d]]) !== 0 || (cubic && (
        sign([[end], [-start], [-h]]) !== 0 || sign([[h, left], [-l]]) !== 0 ||
        sign([[h, right], [-r]]) !== 0 || sign([[3, d], [-2, l], [-r], [-c[2]!]]) !== 0 ||
        sign([[-2, d], [l], [r], [-c[3]!]]) !== 0))) uncertain?.();
      const roots = AutoMovieGeometryExactPolynomialsOperations.encloseCubicLevel(c, 1, 0);
      const at = (u: number) => u === 0 ? start : u === 1 ? end : start + h * u;
      const cut = (time: number, before: boolean, after: boolean) => {
        if (time < 0 || time > duration || before === after) return;
        visit(time, axis, before, after);
      };
      let negative = roots.afterStart < 0;
      cut(start, a < 0, negative);
      for (const root of roots.interior) {
        const lo = at(root.start);
        const hi = at(root.end);
        const after = root.after < 0;
        if (root.count > 1 || hi - lo > tolerance) uncertain?.();
        // A single isolated nonnegative value between two negative
        // limits has no representation as a pair of one-sided values.
        if (negative && after) {
          uncertain?.();
          if (hi >= 0 && hi <= duration) visit(hi, axis, true, true);
        }
        cut(hi, negative, after);
        negative = after;
      }
      cut(end, negative, b < 0);
    }
  }
}
