import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Find the meridian segment cut by a ray, using the last segment first.
 *
 * @param angles Ring angles from the positive gaze axis, in ascending order.
 * @param axes Pairs of unit coordinates of the interior rings in the same order.
 * @returns A reader of the segment index given the ray and its unit coordinates.
 */
export function prepareHumanGlobeSegment(
  angles: Float64Array,
  axes: Float64Array,
): (x: number, rho: number, ux: number, ur: number) => number {
  const last: number = angles.length - 1;
  let previous: number = 0;

  // At a knot retain the angle comparison, including the first segment
  // at a repeated start and the last segment at a repeated end.
  function byAngle(x: number, rho: number): number {
    const a: number = AutoMovieGeometryMath.atan2(rho, x);
    if (a <= angles[0]!) return 0;
    if (a >= angles[last]!) return last - 1;
    let lo: number = 0;
    let hi: number = last;
    while (hi - lo > 1) {
      const mid: number = (lo + hi) >> 1;
      if (angles[mid]! <= a) lo = mid;
      else hi = mid;
    }
    return lo;
  }

  return (x: number, rho: number, ux: number, ur: number): number => {
    let lo: number = 0;
    let hi: number = last;
    let mid: number = previous || 1;
    while (hi - lo > 1) {
      // Both angles lie in [0, pi]. Their difference has the sign of
      // its sine except at opposite poles. Only interior rings divide
      // segments, so the outer two ranges already clamp at the ends.
      const at: number = 2 * (mid - 1);
      const cross: number = axes[at]! * ur - axes[at + 1]! * ux;
      if (cross > UNCERTAIN) {
        lo = mid;
        if (mid === previous) {
          ++mid;
          continue;
        }
      } else if (cross < -UNCERTAIN) hi = mid;
      else return byAngle(x, rho);
      mid = (lo + hi) >> 1;
    }
    previous = lo;
    return lo;
  };
}

// The two binary64 angles together can miss by eight epsilons on [0, pi].
// Dividing by the measured lengths scales the exact sine by at most four
// even for subnormal lengths. Four divisions, two products and a difference
// on components of magnitude at most two add less than 32 more epsilons.
// Inside that envelope use the original angles, including for opposite poles.
const UNCERTAIN: number = 64 * Number.EPSILON;
