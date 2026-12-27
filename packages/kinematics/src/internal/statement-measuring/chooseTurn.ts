import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";

import { turnOtherWay } from "../motion-measuring/turnOtherWay";
import type { IAskedRange } from "./IAskedRange";

const DEGREE: number = 180 / Math.PI;

/**
 * The rotation vector of a turn, radians.
 *
 * One turn has two of them, which go about opposite ways. The one that misses what is asked
 * by less is taken, so a value goes on beyond half a turn and does not jump away from its
 * bound. In a tie the shorter one counts, and at exactly half a turn the one whose first
 * component beside 0 is positive.
 *
 * @param turn Unit quaternion x, y, z, w.
 * @param asked What is asked of the three components, degrees, or `null` for nothing.
 */
export function chooseTurn(
  turn: Float64Array,
  asked: readonly (IAskedRange | null)[] | null,
): Float64Array {
  const short: Float64Array = new Float64Array(3);
  AutoMovieGeometryRotationVectorOperations.vectorOfTurn(
    turn[0]!,
    turn[1]!,
    turn[2]!,
    turn[3]!,
    short,
    0,
  );
  if (asked === null) return short;
  const long: Float64Array = turnOtherWay(short);
  const miss = (vector: Float64Array): number =>
    asked.reduce(
      (sum: number, one: IAskedRange | null, axis: number): number => {
        if (one === null) return sum;
        const value: number = vector[axis]! * DEGREE;
        const gap: number = Math.max(one.least - value, value - one.most, 0);
        return sum + gap * gap;
      },
      0,
    );
  const [near, far] = [miss(short), miss(long)];
  if (far < near) return long;
  return far === near && turn[3] === 0 && (short[0]! || short[1]! || short[2]!) < 0
    ? long
    : short;
}
