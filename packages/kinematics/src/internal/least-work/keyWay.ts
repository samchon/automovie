import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { lengthOf } from "./lengthOf";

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
  return {
    size: degrees(2 * half),
    read: (share: number) => {
      const [before, after]: readonly [number, number] = [
        (1 - share) * half,
        share * half,
      ];
      return {
        value: from.map(
          (one: number, c: number): number => (sin(before) * one + sin(after) * to[c]!) / whole,
        ),
        slope: from.map(
          (one: number, c: number): number => (half * (cos(after) * to[c]! - cos(before) * one)) / whole,
        ),
      };
    },
  };
}

/** The straight way from one key to the next. */
interface IKeyWay {
  /** Its length: metres, degrees or the unit of a channel. */
  readonly size: number;

  /** Give the value at a share of the way and its change with the share. */
  readonly read: (
    share: number,
  ) => { readonly value: readonly number[]; readonly slope: readonly number[] };
}
