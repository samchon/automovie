import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IWayPart } from "../path-laying/IWayPart";
import { remapPart } from "../path-laying/remapPart";
import { EASES } from "./EASES";
import type { ILeanJump } from "./ILeanJump";
import { roundOfRate } from "./roundOfRate";

/** Share of the seconds to the next jump, or to an end, over which half of a jump is taken. */
const SHARE: number = 1 / 4;

/**
 * Take the jumps out of a lean and out of its rate, half of each one before it and half behind it.
 *
 * What is taken runs in and out as one cubic, and the sum of two cubics is one, so nothing is
 * fitted. A jump of the rate is rounded: the lean moves only beside its second, by no more than
 * `strays`, and turns no faster than on the faster side.
 *
 * @param jumps In rising order.
 * @param strays Degrees by which a jump of the rate may move the lean.
 */
export function easeLean(
  curve: IAutoMovieStagedCurve,
  jumps: readonly ILeanJump[],
  strays: number,
): IAutoMovieStagedCurve {
  const [first, last]: readonly [number, number] = [
    curve.times[0]!,
    curve.times.at(-1)!,
  ];
  const eases: readonly IEase[] = jumps.flatMap((
    { second, value, rate },
    index,
  ): readonly IEase[] => {
    const early: number = SHARE * (second - (jumps[index - 1]?.second ?? first));
    const late: number = SHARE * ((jumps[index + 1]?.second ?? last) - second);
    const round: ReturnType<typeof roundOfRate> = roundOfRate(rate, strays, early, late);
    return [
      { from: second - early, to: second, amount: value / 2, shape: EASES.rises },
      { from: second, to: second + late, amount: -value / 2, shape: EASES.falls },
      { from: second - round.early, to: second, amount: round.height * rate, shape: EASES.bends },
      { from: second, to: second + round.late, amount: round.height * rate, shape: EASES.straightens },
    ].filter(({ from, to, amount }) => to > from && amount !== 0);
  });
  const borders: readonly number[] = [
    ...new Set([first, ...eases.flatMap(({ from, to }) => [from, to]), last]),
  ].sort((a, b) => a - b);
  const { times, coefficients }: IWayPart = remapPart(
    { times: [...curve.times], coefficients: [...curve.coefficients] },
    1,
    borders.map((at) => [at, at] as const),
  );
  const all: Float64Array = Float64Array.from(coefficients);
  // Each ease starts at a border of the remapped curve. A rate and a
  // value can overlap, so keep their original order of addition.
  const starts = new Map(times.map((at, piece) => [at, piece]));
  for (const { from, to, amount, shape: [c0, c1, c2, c3] } of eases) {
    const seconds: number = to - from;
    for (let piece = starts.get(from)!; piece + 1 < times.length && times[piece]! < to; ++piece) {
      const at: number = times[piece]!;
      const u: number = (at - from) / seconds;
      // The cubic of the share, written anew from the begin of this piece.
      const anew: readonly number[] = [
        c0 + u * (c1 + u * (c2 + u * c3)),
        (c1 + u * (2 * c2 + 3 * u * c3)) / seconds,
        (c2 + 3 * u * c3) / (seconds * seconds),
        c3 / (seconds * seconds * seconds),
      ];
      anew.forEach((value, power) => {
        all[4 * piece + power] = all[4 * piece + power]! + amount * value;
      });
    }
  }
  return { ...curve, times: Float64Array.from(times), coefficients: all };
}

/** What is added to the lean between two seconds. */
interface IEase {
  readonly from: number;
  readonly to: number;

  /** Degrees. */
  readonly amount: number;

  /** Cubic of the share of these seconds. */
  readonly shape: (typeof EASES)[keyof typeof EASES];
}
