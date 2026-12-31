import type { ICurveTrack } from "./ICurveTrack";
import { componentWay } from "./componentWay";
import { rangeBound } from "./rangeBound";
import { trackSpan } from "./trackSpan";

/**
 * The way (total variation) that one component covers between two seconds: every turn back counts,
 * so it is never below the distance of any two of its values there. It is 0 where nothing moves.
 *
 * @reference [C. de Boor, A Practical Guide to Splines (Springer, rev. ed., 2001), Ch. IV]: piecewise cubic evaluation and derivative-root total variation over knot intervals.
 */
export function wayOver(
  track: ICurveTrack,
  component: number,
  from: number,
  to: number,
  begin?: number,
  end?: number,
): number {
  const { width, knots, stretches, ways, moved } = track;
  const count: number = stretches.length;
  if (from >= to || count === 0) return 0;
  // Whole-track still early-out: zero movement on this component skips binary search and cubic evaluation.
  if (moved[width * count + component] === 0) return 0;
  const first: number = begin ?? trackSpan(track, from, to).first;
  const last: number = end ?? track.span.last;
  const firstBase: number = width * first + component;
  const lastEnd: number = width * (last + 1) + component;
  if (moved[lastEnd] === moved[firstBase]) return 0;
  const offset: number = 4 * component;
  if (first === last) {
    const start: number = knots[first]!;
    return componentWay(
      stretches[first]!.coefficients,
      offset,
      from - start,
      to - start,
    );
  }
  const low: number = firstBase + width;
  const high: number = width * last + component;
  const head: number = moved[low] === moved[firstBase]
    ? 0
    : componentWay(
        stretches[first]!.coefficients,
        offset,
        from - knots[first]!,
        knots[first + 1]! - knots[first]!,
      );
  const whole: number = moved[high] === moved[low]
    ? 0
    : rangeBound(track, ways[component]!, first + 1, last, true);
  const tail: number = moved[lastEnd] === moved[high]
    ? 0
    : componentWay(
        stretches[last]!.coefficients,
        offset,
        0,
        to - knots[last]!,
      );
  return head + whole + tail;
}
