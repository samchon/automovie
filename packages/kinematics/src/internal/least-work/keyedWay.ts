import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IBaseKey } from "./IBaseKey";
import type { ICurveKnot } from "./ICurveKnot";
import type { IKeyedCurves } from "./IKeyedCurves";
import type { IPacedWay } from "./IPacedWay";
import { chainCurves } from "./chainCurves";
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
  // End a spline on the left side of each jump. Its tangent system must
  // not see a single key from the following run or vice versa.
  const parts: IAutoMovieStagedCurve[] = [];
  let begin = 0;
  for (let index = 1; index < keys.length; ++index) {
    const { incoming, second } = keys[index]!;
    if (!incoming) continue;
    const run = [...keys.slice(begin, index), { second, ...incoming }];
    parts.push(joinKeys(kind, run, begin === 0 ? from : from.map(() => 0), write, name + "/" + begin).way!);
    begin = index;
  }
  if (!begin) return joinKeys(kind, keys, from, write, name);
  const tail = joinKeys(kind, keys.slice(begin), from.map(() => 0), write, name + "/" + begin);
  if (tail.way) parts.push(tail.way);
  const way = chainCurves(parts);
  return {
    way: tail.way ? way : { ...way, terminal: Float64Array.from(tail.end.value) },
    end: tail.end,
    last: keys.at(-1)!.second - keys.at(-2)!.second,
  };
}

function joinKeys(
  kind: IAutoMovieStagedCurve["kind"],
  keys: readonly IBaseKey[],
  from: readonly number[],
  write: IKeyedCurves | undefined,
  name: string,
): IPacedWay {
  let allStated: boolean = true;
  for (let index: number = 1; index < keys.length - 1; ++index) {
    if (keys[index]!.rate === null) {
      allStated = false;
      break;
    }
  }
  let knots: ICurveKnot[];
  if (allStated) {
    let zeros: number[] | undefined;
    const zeroRate = (): readonly number[] =>
      (zeros ??= new Array<number>(from.length).fill(0));
    knots = keys.map(
      ({ second, value, rate }: IBaseKey, index: number): ICurveKnot => ({
        second,
        value,
        rate: rate !== null
          ? rate
          : index === 0
            ? from
            : zeroRate(),
      }),
    );
  } else {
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
    knots = keys.map(
      ({ second, value }: IBaseKey, index: number): ICurveKnot => ({
        second,
        value,
        rate: rates.map((row: number[]): number => row[index]!),
      }),
    );
  }
  const way: IAutoMovieStagedCurve | null = knots.length > 1
    ? write
      ? write(name, kind, knots)
      : knotCurve(kind, knots)
    : null;
  return {
    way,
    end: knots.at(-1)!,
    last: keys.length > 1 ? keys.at(-1)!.second - keys.at(-2)!.second : null,
  };
}
