import type { IAutoMovieVector2 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Lay one cubic Bezier curve between each two neighbours of a row of places, so that together they have no corner.
 *
 * At a place between two others the curve goes on along each axis by the lesser of the ways per metre to both, and not at
 * all where these go against each other. So along neither axis it ever goes beyond the two places between which it runs. It
 * begins and ends with an even bend.
 *
 * @reference F. N. Fritsch and R. E. Carlson, Monotone piecewise cubic interpolation, SIAM J. Numerical Analysis 17, 1980
 */
export function cutSmooth(
  places: readonly IAutoMovieVector2[],
): readonly (readonly IAutoMovieVector2[])[] {
  const count: number = places.length - 1;
  const spans: readonly number[] = places.slice(1).map((b, i) =>
    hypotBinary64(b.x - places[i]!.x, b.y - places[i]!.y),
  );
  const [x, y]: readonly number[][] = (["x", "y"] as const).map(
    (axis): number[] => {
      const slopes: readonly number[] = spans.map((span, i) =>
        span === 0 ? 0 : (places[i + 1]![axis] - places[i]![axis]) / span,
      );
      const goes: number[] = places.map((_, i) => {
        if (i === 0 || i === count) return 0;
        const [a, b]: readonly [number, number] = [slopes[i - 1]!, slopes[i]!];
        return a * b > 0 ? Math.sign(a) * Math.min(Math.abs(a), Math.abs(b)) : 0;
      });
      if (count === 1) return [slopes[0]!, slopes[0]!];
      goes[0] = (3 * slopes[0]! - goes[1]!) / 2;
      goes[count] = (3 * slopes[count - 1]! - goes[count - 1]!) / 2;
      return goes;
    },
  );
  return spans.map((span, i) => {
    const [a, b]: readonly [IAutoMovieVector2, IAutoMovieVector2] = [
      places[i]!,
      places[i + 1]!,
    ];
    const third: number = span / 3;
    return [
      a,
      { x: a.x + third * x![i]!, y: a.y + third * y![i]! },
      { x: b.x - third * x![i + 1]!, y: b.y - third * y![i + 1]! },
      b,
    ];
  });
}
