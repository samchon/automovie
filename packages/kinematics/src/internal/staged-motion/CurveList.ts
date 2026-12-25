import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { equalNumbers } from "./equalNumbers";

/**
 * The curves of a motion, in which equal ones have one number and equal lists of times
 * are one array.
 *
 * A few numbers of a curve find those that may equal it, and all numbers decide. So a
 * comparison is made only where it is likely to hold.
 *
 * @reference Cocos Engine `14bdffb9` (MIT), `cocos/core/curves/keys-shared-curves.ts`
 *   43-148: many values share one list of times. Its times of 32 bits and its tolerance
 *   between two times are not taken.
 */
export class CurveList {
  /** The curves by their number. */
  public readonly curves: IAutoMovieStagedCurve[] = [];

  private readonly numbers: Map<string, number[]> = new Map();
  private readonly times: Map<string, Float64Array[]> = new Map();

  /** Give a curve its number. */
  public add(curve: IAutoMovieStagedCurve): number {
    const { kind, width, coefficients } = curve;
    const times: Float64Array = this.share(curve.times);
    const last: number = coefficients.length - 4;
    const alike: number[] = bucketOf(
      this.numbers,
      `${kind} ${times.length} ${times[0]!} ${coefficients[0]!} ${coefficients[1]!} ${coefficients[last]!} ${coefficients[last + 1]!}`,
    );
    const known: number | undefined = alike.find(
      (one) => this.curves[one]!.times === times && equalNumbers(this.curves[one]!.coefficients, coefficients),
    );
    if (known !== undefined) return known;
    alike.push(this.curves.length);
    return this.curves.push(times === curve.times ? curve : { kind, width, times, coefficients }) -
      1;
  }

  private share(times: Float64Array): Float64Array {
    const alike: Float64Array[] = bucketOf(
      this.times,
      `${times.length} ${times[0]!} ${times[1]!} ${times[times.length - 1]!}`,
    );
    const known: Float64Array | undefined = alike.find((one) =>
      equalNumbers(one, times),
    );
    if (known) return known;
    alike.push(times);
    return times;
  }
}

function bucketOf<Value>(buckets: Map<string, Value[]>, key: string): Value[] {
  const known: Value[] | undefined = buckets.get(key);
  if (known) return known;
  const bucket: Value[] = [];
  buckets.set(key, bucket);
  return bucket;
}
