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
    const n: number = keys.length;
    const width: number = keys[0]!.value.length;
    const seconds: number[] = new Array<number>(n);
    for (let i: number = 0; i < n; ++i) seconds[i] = keys[i]!.second;
    if (width === 1) {
      const vals: number[] = new Array<number>(n);
      const stated: (number | null)[] = new Array<number | null>(n);
      for (let i: number = 0; i < n; ++i) {
        const key: IBaseKey = keys[i]!;
        vals[i] = key.value[0]!;
        stated[i] = key.rate !== null
          ? key.rate[0]!
          : i === 0
            ? from[0]!
            : i === n - 1
              ? 0
              : null;
      }
      const row: number[] = keyedRates(seconds, vals, stated);
      knots = new Array<ICurveKnot>(n);
      for (let i: number = 0; i < n; ++i) {
        const key: IBaseKey = keys[i]!;
        knots[i] = { second: key.second, value: key.value, rate: [row[i]!] };
      }
    } else {
      const rates: number[][] = new Array<number[]>(width);
      for (let c: number = 0; c < width; ++c) {
        const vals: number[] = new Array<number>(n);
        const stated: (number | null)[] = new Array<number | null>(n);
        for (let i: number = 0; i < n; ++i) {
          const key: IBaseKey = keys[i]!;
          vals[i] = key.value[c]!;
          stated[i] = key.rate !== null
            ? key.rate[c]!
            : i === 0
              ? from[c]!
              : i === n - 1
                ? 0
                : null;
        }
        rates[c] = keyedRates(seconds, vals, stated);
      }
      knots = new Array<ICurveKnot>(n);
      for (let i: number = 0; i < n; ++i) {
        const key: IBaseKey = keys[i]!;
        const knotRate: number[] = new Array<number>(width);
        for (let c: number = 0; c < width; ++c) knotRate[c] = rates[c]![i]!;
        knots[i] = { second: key.second, value: key.value, rate: knotRate };
      }
    }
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
