import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieGeometryOutwardIntervalOperations } from "@automovie/geometry";

import { commonRange } from "./commonRange";

type Range = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;

const fromCosine = (c: number): number => AutoMovieGeometryMath.atan2(Math.sqrt(Math.max(0, 1 - c * c)), c);
const fromSine = (s: number): number => AutoMovieGeometryMath.atan2(s, Math.sqrt(Math.max(0, 1 - s * s)));

/**
 * The range of an angle from 0 to half a turn, in radians, from those of its cosine and its sine.
 *
 * The cosine is tight near a right angle and the sine near both ends, so what each of them
 * allows is cut with the other.
 *
 * @param cosine Within -1 and 1.
 * @param sine Within 0 and 1.
 */
export function angleRange(cosine: Range, sine: Range): Range {
  const across: Range = cosine[0] > 0
    ? [fromSine(sine[0]), fromSine(sine[1])]
    : cosine[1] < 0
      ? [Math.PI - fromSine(sine[1]), Math.PI - fromSine(sine[0])]
      : [0, Math.PI];
  return commonRange([fromCosine(cosine[1]), fromCosine(cosine[0])], across);
}
