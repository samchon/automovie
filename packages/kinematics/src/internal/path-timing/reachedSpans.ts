import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IPlainRange } from "./IPlainRange";

/**
 * Find where a share is reached between two seconds, in order of time.
 *
 * A stretch is halved until its bounds say that the share is reached everywhere or
 * nowhere in it, so no stretch is missed and none is told that does not reach it. Where
 * both bounds lie within the blur, or the stretch is shorter than the width, its ends
 * decide, and the second at which the share is reached or left is found between them.
 *
 * @param share Bounds of the share from one second to another.
 * @param width Width to which such a second is found.
 */
export function reachedSpans(
  share: (from: number, to: number) => IPlainRange,
  from: number,
  to: number,
  width: number,
): readonly IPlainRange[] {
  const { least, greatest }: IPlainRange = share(from, to);
  if (least >= REACHED) return [{ least: from, greatest: to }];
  if (greatest >= REACHED) {
    const middle: number = (from + to) / 2;
    if (to - from > width && greatest - least > BLUR)
      return [...reachedSpans(share, from, middle, width), ...reachedSpans(share, middle, to, width)];
    const reached = (second: number): boolean => share(second, second).greatest >=
      REACHED;
    const [begins, ends]: readonly [boolean, boolean] = [
      reached(from),
      reached(to),
    ];
    if (begins && ends) return [{ least: from, greatest: to }];
    if (begins)
      return [{ least: from, greatest: AutoMovieGeometryMath.bracketedBisection(reached, from, to, width, "lower") }];
    if (ends)
      return [{ least: AutoMovieGeometryMath.bracketedBisection(reached, to, from, width, "lower"), greatest: to }];
  }
  return [];
}

/** Share of a limit from which it counts as reached. */
const REACHED = 0.999;

/** Difference of two shares below which a stretch is judged by its ends. */
const BLUR = 1e-4;
