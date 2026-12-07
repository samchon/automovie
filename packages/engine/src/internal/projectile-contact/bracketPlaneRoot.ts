import type { IAutoMovieMotionInterval } from "@automovie/interface";

import {
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";

/** Enclose a root between adjacent nonnegative binary64 seconds. */
export function bracketPlaneRoot(
  compare: (t: IMotionKeyFraction) => number,
  estimate: number,
  start: number,
  end: number,
): IAutoMovieMotionInterval {
  const view: DataView = new DataView(new ArrayBuffer(8));
  function bits(t: number): bigint {
    view.setFloat64(0, t === 0 ? 0 : t);
    return view.getBigUint64(0);
  }
  function seconds(binary: bigint): number {
    view.setBigUint64(0, binary);
    return view.getFloat64(0);
  }
  let low: bigint = bits(start);
  let high: bigint = bits(end);
  if (start < estimate && estimate < end) {
    const order: number = compare(toMotionKeyFraction(estimate));
    if (order === 0) return { start: estimate, end: estimate };
    const candidate: bigint = bits(estimate);
    const neighboring: bigint = candidate + (order < 0 ? 1n : -1n);
    const neighbor: number = seconds(neighboring);
    const other: number = compare(toMotionKeyFraction(neighbor));
    if (other === 0) return { start: neighbor, end: neighbor };
    if (order !== other)
      return order < 0
        ? { start: estimate, end: neighbor }
        : { start: neighbor, end: estimate };
    if (order < 0) low = neighboring;
    else high = neighboring;
  }
  while (high - low > 1n) {
    const middle: bigint = (low + high) >> 1n;
    const time: number = seconds(middle);
    const order: number = compare(toMotionKeyFraction(time));
    if (order === 0) return { start: time, end: time };
    if (order < 0) low = middle;
    else high = middle;
  }
  return { start: seconds(low), end: seconds(high) };
}
