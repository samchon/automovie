import type {
  IAutoMovieModelBow,
  IAutoMovieVector2,
} from "@automovie/interface";

import { tanBinary64 } from "../binary64/binary64Operations";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";

/**
 * Corners of a bowed way between its two ends, each with its share of the way.
 *
 * The parabola `from + D t + 4 bow t (1 - t)` leaves a chord over the share `1 / n` by
 * the bow over `n²`. Its direction `D + 4 bow (1 - 2 t)` changes by twice `4 bow / n`
 * from one chord to the next, seen from the smallest length that it has on the way.
 *
 * @param within Metres a chord may lie off the way.
 */
export function bowPlaces(
  from: IAutoMovieVector2,
  to: IAutoMovieVector2,
  { bow, segments }: IAutoMovieModelBow,
  within: number = DRAWN_DEVIATION,
): (IAutoMovieVector2 & { readonly share: number })[] {
  const across: IAutoMovieVector2 = { x: to.x - from.x, y: to.y - from.y };
  const size: number = hypotBinary64(bow.x, bow.y);
  if (!(hypotBinary64(across.x, across.y) > 0))
    throw new RangeError("A bowed way needs two points that lie apart");
  const count: number = segments ?? Math.max(1,
    Math.ceil(Math.sqrt(size / within)),
    Math.ceil((4 * size) / (leastDirection(across, bow) * HALF_TURN)));
  if (!(Number.isSafeInteger(count) && count > 0 && count < 0xffffffff))
    throw new RangeError("A bowed way needs a whole number of edges and must not run back along itself");
  return Array.from({ length: count - 1 }, (_, i) => {
    const share: number = (i + 1) / count;
    const off: number = 4 * share * (1 - share);
    return {
      x: from.x + across.x * share + bow.x * off,
      y: from.y + across.y * share + bow.y * off,
      share,
    };
  });
}

/** Smallest length of the way's direction, which runs evenly from one end to the other. */
function leastDirection(
  across: IAutoMovieVector2,
  bow: IAutoMovieVector2,
): number {
  const [x, y]: readonly [number, number] = [4 * bow.x, 4 * bow.y];
  const squared: number = x * x + y * y;
  const at: number = squared > 0
    ? Math.min(1, Math.max(-1, -(across.x * x + across.y * y) / squared))
    : 0;
  return hypotBinary64(across.x + at * x, across.y + at * y);
}

/** Tangent of half the most that two edges turn, 20 degrees. */
const HALF_TURN: number = tanBinary64(Math.PI / 18);
