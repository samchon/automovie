import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IKeyWay } from "./IKeyWay";
import { lengthOf } from "./lengthOf";
import { turnVariation } from "./turnVariation";

/**
 * Join two keys by the straight way between them: a line for a value and a place, one turn
 * about one axis for an attitude.
 *
 * Beyond its ends it goes on in the same way. Two attitudes have to stand on the same side
 * of their four numbers.
 */
export function keyWay(
  kind: IAutoMovieStagedCurve["kind"],
  from: readonly number[],
  to: readonly number[],
): IKeyWay {
  const apart: number[] = from.map(
    (one: number, c: number): number => to[c]! - one,
  );
  const distance: number = lengthOf(apart);
  const line: IKeyWay = {
    size: distance,
    read: (share: number) => ({
      value: from.map(
        (one: number, c: number): number => one + share * apart[c]!,
      ),
      slope: apart,
    }),
    rates: (share: Float64Array) => share.map((rate: number): number => rate * distance),
  };
  if (kind !== "attitude") return line;

  const { atan2, cos, degrees, sin } = AutoMovieGeometryMath;
  // The four numbers go around by half of the angle.
  const half: number = 2 *
    atan2(distance, lengthOf(from.map((
    one: number,
    c: number,
  ): number => one + to[c]!)));
  const whole: number = sin(half);
  if (whole === 0) return { ...line, size: degrees(2 * half) };
  /** Known once something asks for a bound. */
  let farthest: number | null = null;
  return {
    size: degrees(2 * half),
    read: (share: number) => {
      const before: number = (1 - share) * half;
      const after: number = share * half;
      const sinBefore: number = sin(before);
      const sinAfter: number = sin(after);
      const cosBefore: number = cos(before);
      const cosAfter: number = cos(after);
      return {
        value: from.map(
          (one: number, c: number): number => (sinBefore * one + sinAfter * to[c]!) / whole,
        ),
        slope: from.map(
          (one: number, c: number): number => (half * (cosAfter * to[c]! - cosBefore * one)) / whole,
        ),
      };
    },
    rates: (share: Float64Array) => {
      farthest ??= farthestOf(from, to, cos(half), whole);
      const reach: number = farthest;
      return turnVariation(share.map((rate: number): number => rate * half))
        .map((rate: number): number => rate * reach);
    },
  };
}

/**
 * Greatest length on the ellipse around which the four numbers of a turn go.
 *
 * It lies between the row at the begin and the one a quarter around behind it, and so does every change of the
 * numbers by the angle.
 */
function farthestOf(from: readonly number[], to: readonly number[], cosine: number, sine: number): number {
  const across: readonly number[] = from.map(
    (one: number, c: number): number => (to[c]! - cosine * one) / sine,
  );
  const dot = (first: readonly number[], second: readonly number[]): number =>
    first.reduce((sum: number, one: number, c: number): number => sum + one * second[c]!, 0);
  const [a, b, both]: readonly [number, number, number] = [dot(from, from), dot(across, across), dot(from, across)];
  return Math.sqrt((a + b + Math.sqrt((a - b) * (a - b) + 4 * both * both)) / 2);
}
