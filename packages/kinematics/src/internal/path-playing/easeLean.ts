import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IWayPart } from "../path-laying/IWayPart";
import { fadeOffset } from "../path-laying/fadeOffset";
import { remapPart } from "../path-laying/remapPart";
import type { ILeanJump } from "./ILeanJump";

/** Share of the seconds to the next jump, or to an end, over which half of a jump is taken. */
const SHARE: number = 1 / 4;

/**
 * Take the jumps out of a lean by leaning half of each one before it and half behind it.
 *
 * Each half runs in and out with a rate of 0, as `3 s² - 2 s³` of its share `s`, and the sum of two
 * cubics is one, so nothing is fitted.
 */
export function easeLean(
  curve: IAutoMovieStagedCurve,
  jumps: readonly ILeanJump[],
): IAutoMovieStagedCurve {
  const [first, last]: readonly [number, number] = [
    curve.times[0]!,
    curve.times.at(-1)!,
  ];
  const whole: IWayPart = {
    times: [...curve.times],
    coefficients: [...curve.coefficients],
  };
  const borders: readonly number[] = [
    first,
    ...jumps.map(({ second }) => second),
    last,
  ];
  const times: number[] = [first];
  const coefficients: number[] = [];
  for (let run: number = 1; run < borders.length; ++run) {
    const [from, to]: readonly [number, number] = [
      borders[run - 1]!,
      borders[run]!,
    ];
    if (to <= from) continue;
    const length: number = to - from;
    /** This run over its own seconds, read forward or backward. */
    const read = (backward: boolean, part: IWayPart): IWayPart => (backward
      ? turnBack(part, length)
      : part);
    let part: IWayPart = remapPart(whole, 1, [
      [0, from],
      [length, to],
    ]);
    const [came, goes]: readonly [ILeanJump | undefined, ILeanJump | undefined] = [
      jumps[run - 2],
      jumps[run - 1],
    ];
    if (came)
      part = fadeOffset(part, [-came.value / 2], SHARE * length, length);
    if (goes)
      part =
        read(true, fadeOffset(read(true, part), [goes.value / 2], SHARE * length, length));
    times.push(
      ...part.times.slice(1).map((at, index, all) => (index === all.length - 1 ? to : from + at)),
    );
    coefficients.push(...part.coefficients);
  }
  return {
    ...curve,
    times: Float64Array.from(times),
    coefficients: Float64Array.from(coefficients),
  };
}

/** A curve of one number read from its end to its begin. */
function turnBack({ times, coefficients }: IWayPart, end: number): IWayPart {
  const pieces: readonly number[] = times.slice(1).map((_, piece) => piece).reverse();
  return {
    times: [...times].reverse().map((at) => end - at),
    coefficients: pieces.flatMap((piece) => {
      const length: number = times[piece + 1]! - times[piece]!;
      const [k0, k1, k2, k3]: readonly number[] = coefficients.slice(
        4 * piece,
        4 * piece + 4,
      );
      return [
        k0! + length * (k1! + length * (k2! + length * k3!)),
        -(k1! + length * (2 * k2! + 3 * length * k3!)),
        k2! + 3 * length * k3!,
        -k3!,
      ];
    }),
  };
}
