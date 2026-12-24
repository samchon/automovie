import type { IBaseKey } from "./IBaseKey";
import type { IPacedWay } from "./IPacedWay";
import { keyedRates } from "./keyedRates";

/**
 * Join keys by cubics that pass through all of them.
 *
 * @param from Rate that is there at the first key. It counts where that key states none.
 */
export function keyedWay(keys: readonly IBaseKey[], from: readonly number[]): IPacedWay {
  const seconds: number[] = keys.map(({ second }: IBaseKey): number => second);
  const rates: number[][] = keys[0]!.value.map((_: number, c: number): number[] =>
    keyedRates(
      seconds,
      keys.map(({ value }: IBaseKey): number => value[c]!),
      keys.map(({ rate }: IBaseKey, index: number): number | null =>
        rate !== null ? rate[c]! : index === 0 ? from[c]! : index === keys.length - 1 ? 0 : null,
      ),
    ),
  );
  return {
    knots: keys.map(({ second, value }: IBaseKey, index: number) => ({
      second,
      value,
      rate: rates.map((row: number[]): number => row[index]!),
    })),
    last: keys.length > 1 ? seconds.at(-1)! - seconds.at(-2)! : null,
  };
}
