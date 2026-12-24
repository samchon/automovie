import { AutoMovieGeometryRomTolerance as tolerance } from "@automovie/geometry";

/**
 * Search the two directions from the preferred contact spin. Each quadrant
 * bounds one monotone branch of sine and cosine. Minimize the worst fit
 * violation inside it, then bisect back to the nearest admitted boundary.
 * Only an actual successful fit may supply the result.
 */
export function solveContactSpin(
  from: number, to: number, bias: number, violation: (degrees: number) => number,
): number | undefined {
  if (from <= bias && bias <= to) {
    // Domain holds.
  } else return;
  if (violation(bias) === 0) return bias;
  const ratio = (Math.sqrt(5) - 1) / 2;
  let best: number | undefined;
  let distance = Infinity;
  for (const direction of [1, -1]) {
    const limit = Math.min(360, direction > 0 ? to - bias : bias - from);
    const at = (offset: number) => Math.max(
      from,
      Math.min(to, bias + direction * offset),
    );
    for (let start = 0; start < Math.min(limit, distance); start += 90) {
      let lo = start, hi = Math.min(start + 90, limit, distance);
      const end = hi;
      let a = hi - ratio * (hi - lo), b = lo + ratio * (hi - lo);
      let left = violation(at(a)), right = violation(at(b));
      while (Math.min(left, right) > 0 && hi - lo > tolerance) {
        if (left <= right) {
          hi = b;
          b = a;
          right = left;
          a = hi - ratio * (hi - lo);
          left = violation(at(a));
        } else {
          lo = a;
          a = b;
          left = right;
          b = lo + ratio * (hi - lo);
          right = violation(at(b));
        }
      }
      if (left !== 0 && right !== 0 && violation(at(end)) !== 0) continue;
      hi = left === 0 ? a : right === 0 ? b : end;
      lo = start;
      while (hi - lo > tolerance) {
        const mid = (lo + hi) / 2;
        if (violation(at(mid)) === 0) hi = mid;
        else lo = mid;
      }
      if (hi < distance) {
        best = at(hi);
        distance = hi;
      }
      break;
    }
  }
  return best;
}
