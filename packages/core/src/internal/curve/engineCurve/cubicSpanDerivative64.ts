import {
  type AutoMovieCubicBezierControls3,
  type AutoMovieVector3Tuple,
} from "@automovie/interface";

import { AutoMovieCoreMath } from "../../../math/algebra/AutoMovieCoreMath";

/**
 * Read one span's Bernstein derivative in local t.
 *
 * Its three control differences are each computed once.
 */
export function cubicSpanDerivative64(
  p: AutoMovieCubicBezierControls3,
): (t: number) => Readonly<AutoMovieVector3Tuple> {
  const differences: number[][] = [0, 1, 2].map((i: number): number[] =>
    [0, 1, 2].map((axis: number): number => p[i + 1]![axis]! - p[i]![axis]!),
  );
  // Detects overflow of this code's own control differences, which leaves the
  // speed unreadable.
  if (
    differences.some((d: number[]): boolean =>
      d.some(AutoMovieCoreMath.overflowsBinary64),
    )
  )
    throw new Error("Cubic speed integration overflow");
  return (t: number): Readonly<AutoMovieVector3Tuple> => {
    const s: number = 1 - t;
    function component(axis: number): number {
      return (
        3 *
        (s * s * differences[0]![axis]! +
          2 * s * t * differences[1]![axis]! +
          t * t * differences[2]![axis]!)
      );
    }
    return [component(0), component(1), component(2)];
  };
}
