import type { IWayPart } from "./IWayPart";
import { remapPart } from "./remapPart";

/**
 * Begin a curve beside its own value, and bring it back onto itself with the rate that it has.
 *
 * The offset runs out as `1 - 3 s² + 2 s³` of the share `s` of the stretch. Its rate is 0 at both
 * ends, and the sum of two cubics is one, so nothing is fitted.
 *
 * @param offset What the curve is off by at 0, for each number.
 * @param until The parameter from which on it has its own value.
 * @param end The last parameter of the curve.
 */
export function fadeOffset(
  part: IWayPart,
  offset: readonly number[],
  until: number,
  end: number = 1,
): IWayPart {
  const width: number = offset.length;
  const borders: readonly (readonly [at: number, was: number])[] = [
    [0, 0],
    [until, until],
    ...(until < end ? [[end, end] as const] : []),
  ];
  const { times, coefficients } = remapPart(part, width, borders);
  const all: number[] = [...coefficients];
  times.slice(0, -1).forEach((at, piece) => {
    if (at >= until) return;
    const share: number = at / until;
    // The cubic of the share, written anew from the begin of this piece.
    const fade: readonly number[] = [
      1 - 3 * share * share + 2 * share * share * share, (6 * share * (share - 1)) / until, (6 * share - 3) / (until * until), 2 / (until * until * until),
    ];
    offset.forEach((size, c) => fade.forEach((value, power) => (all[4 * (width * piece + c) + power]! += size * value)));
  });
  return { times, coefficients: all };
}
