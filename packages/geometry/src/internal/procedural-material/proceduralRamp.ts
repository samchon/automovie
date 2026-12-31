import type { IAutoMovieProceduralPattern } from "@automovie/interface";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { exactRampValue } from "./exactRampValue";
import { lerp } from "./lerp";

const LEAST_NORMAL: number = powerOfTwo(-1022);

/** Interpolate the enclosing pair of ordered keys, extending the ends. */
export function proceduralRamp(
  keys: readonly IAutoMovieProceduralPattern.IRampKey[],
  x: number,
): number {
  let low: number = 0;
  let high: number = keys.length - 1;
  if (x <= keys[low]!.at) return keys[low]!.value;
  if (x >= keys[high]!.at) return keys[high]!.value;
  while (high - low > 1) {
    const middle: number = Math.floor((low + high) / 2);
    const key: IAutoMovieProceduralPattern.IRampKey = keys[middle]!;
    if (x === key.at) return key.value;
    if (x < key.at) high = middle;
    else low = middle;
  }
  const a: IAutoMovieProceduralPattern.IRampKey = keys[low]!;
  const b: IAutoMovieProceduralPattern.IRampKey = keys[high]!;
  if (a.value === b.value) return a.value;
  // Opposite ordinates can cancel a small result. A long interval can
  // overflow even though both endpoint values and their blend fit.
  const span: number = b.at - a.at;
  if (
    span === Infinity ||
    (a.value < 0 && b.value > 0) ||
    (b.value < 0 && a.value > 0)
  )
    return exactRampValue(a, b, x);
  // Interpolate from the nearer key. Its contribution cannot be erased
  // by rounding the other endpoint's weight to one.
  const left: number = x - a.at;
  const right: number = b.at - x;
  const t: number = Math.min(left, right) / span;
  if (t < LEAST_NORMAL) return exactRampValue(a, b, x);
  return left <= right ? lerp(a.value, b.value, t) : lerp(b.value, a.value, t);
}
