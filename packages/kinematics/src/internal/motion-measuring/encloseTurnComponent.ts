import {
  AutoMovieGeometryMath,
  AutoMovieGeometryOutwardIntervalOperations,
} from "@automovie/geometry";

import type { IEnclosed } from "./IEnclosed";
import type { ITrackSpan } from "./ITrackSpan";
import { commonRange } from "./commonRange";
import { cubicControlRange } from "./cubicControlRange";
import { readTurnVector } from "./readTurnVector";
import { speedRange } from "./speedRange";

/**
 * Enclose one component of the rotation vector from the first frame to the second, in
 * radians, and give the whole vector at the end.
 *
 * A rotation has two vectors, `r` and one that turns the other way round. The one that is
 * followed from `begin` is meant, so a component does not jump at half a turn. The answer
 * is `null` where the span is too long to follow it, or could reach a whole turn.
 *
 * @param begin The vector at the begin of the span.
 */
export function encloseTurnComponent(
  span: ITrackSpan,
  axis: 0 | 1 | 2,
  begin: Float64Array,
): (IEnclosed & { readonly vector: Float64Array }) | null {
  const { axes, seconds, turning, axesErrors: [error] } = span;
  const vector: Float64Array = readTurnVector(span.end.axes, begin);
  const travel: number = turning * seconds;
  const [from, to] = [lengthOf(begin), lengthOf(vector)];
  const [low, high] = speedRange(from, to, travel);
  // The greatest stretch of the map from a turning speed to the rate of the vector.
  const half: number = high / 2;
  const reach: number = high < 2 * Math.PI ? stretch(half) * travel : Infinity;
  if (reach >= Math.PI) return null;

  const [first, last] = [begin[axis]!, vector[axis]!];
  const wide: Range = speedRange(first, last, reach);
  if (high >= Math.PI || error === Infinity)
    return { least: wide[0], most: wide[1], first, last, vector };

  // Half of the skew part of the rotation is the vector times sin(turn) / turn.
  const [plus, minus] = [
    axes[3 * ((axis + 1) % 3) + ((axis + 2) % 3)]!,
    axes[3 * ((axis + 2) % 3) + ((axis + 1) % 3)]!,
  ];
  const skew: Range = cubicControlRange(
    plus.map((value, index) => (value - minus[index]!) / 2),
    seconds,
    0,
    error,
  );
  const tight: Range = AutoMovieGeometryOutwardIntervalOperations.multiplyOutwardIntervals(
    skew,
    [stretch(Math.max(0, low)), stretch(high)],
  );
  const [least, most] = commonRange(wide, tight);
  return { least, most, first, last, vector };
}

type Range = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;
const lengthOf = (v: Float64Array): number => Math.sqrt(
  v[0]! * v[0]! + v[1]! * v[1]! + v[2]! * v[2]!,
);

const stretch = (turn: number): number => (turn > 0
  ? turn / AutoMovieGeometryMath.sin(turn)
  : 1);
