import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IBaseKey } from "./IBaseKey";
import type { ICurveKnot } from "./ICurveKnot";
import type { IKeyedCurves } from "./IKeyedCurves";
import type { IPacedWay } from "./IPacedWay";
import { keyedRates } from "./keyedRates";
import { knotCurve } from "./knotCurve";

/**
 * Join keys by cubics that pass through all of them.
 *
 * @param from Rate that is there at the first key. It counts where that key states none.
 */
export function keyedWay(
  kind: IAutoMovieStagedCurve["kind"],
  keys: readonly IBaseKey[],
  from: readonly number[],
  write?: IKeyedCurves,
  name: string = "",
): IPacedWay {
  const seconds: number[] = keys.map(({ second }: IBaseKey): number => second);
  const rates: number[][] = keys[0]!.value.map(
    (_: number, c: number): number[] =>
      keyedRates(
        seconds,
        keys.map(({ value }: IBaseKey): number => value[c]!),
        keys.map(({ rate }: IBaseKey, index: number): number | null =>
          rate !== null
            ? rate[c]!
            : index === 0
              ? from[c]!
              : index === keys.length - 1
                ? 0
                : null,
        ),
      ),
  );
  const knots: ICurveKnot[] = keys.map(
    ({ second, value }: IBaseKey, index: number): ICurveKnot => ({
      second,
      value,
      rate: rates.map((row: number[]): number => row[index]!),
    }),
  );
  const way: IAutoMovieStagedCurve | null = knots.length > 1
    ? write
      ? write(name, kind, knots)
      : knotCurve(kind, knots)
    : null;
  return {
    way,
    end: knots.at(-1)!,
    last: keys.length > 1 ? seconds.at(-1)! - seconds.at(-2)! : null,
  };
}
