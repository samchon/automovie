import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagedCurve,
  IAutoMovieStagingPaceEased,
  IAutoMovieStagingPaceEven,
} from "@automovie/interface";

import { easedWay } from "../least-work/easedWay";
import { keyedWay } from "../least-work/keyedWay";
import { timedWay } from "../least-work/timedWay";
import { curveOfScalarKeys } from "./curveOfScalarKeys";

/**
 * Lay a number that is given at some seconds as cubics between its first and its last key.
 *
 * A keyed movement uses the rates of its laid base, starting at rest unless stated.
 * For an added amount a key without a rate takes the mean of the slopes beside it, limited so that no piece goes
 * beyond the values at its ends. The first and the last one take none, because the number keeps
 * its value outside of its keys. Of two keys at one second the later counts. A key whose second
 * never comes is no key.
 *
 * @returns The value alone where one key counts, and `null` where none does.
 *
 * @reference [F. N. Fritsch and R. E. Carlson, Monotone Piecewise Cubic Interpolation, SIAM J. Numer. Anal. 17(2):238–246 (1980)](https://doi.org/10.1137/0717021): shape-preserving monotone cubic Hermite interpolation via tangent limiting.
 */
export function curveOfKeys(
  keys: readonly ITimedKey[],
  pace: "scalar" | "keyed" | AutoMovieResolvedNumbers<IAutoMovieStagingPaceEased | IAutoMovieStagingPaceEven> = "scalar",
): IAutoMovieStagedCurve | number | null {
  if (pace === "scalar") return curveOfScalarKeys(keys, keys.map(({ second }) => second));
  const byTime = new Map<number, ITimedKey>();
  for (let i: number = 0; i < keys.length; ++i) {
    const key: ITimedKey = keys[i]!;
    if (Number.isFinite(key.second)) byTime.set(key.second, key);
  }
  const count: number = byTime.size;
  if (count === 0) return null;
  if (count === 1) return byTime.values().next().value!.value;
  const known = [...byTime.values()].sort((a, b) => a.second - b.second);
  const knots = known.map(({ second, value, rate }) => ({
    second, value: [value], rate: rate === null ? null : [rate],
  }));
  if (pace === "keyed") return keyedWay("scalar", knots, [0]).way;
  // An intervening contact reads the original pace. Limits and findings
  // belong to the base that lays the row, not to this requested value.
  if (pace.type === "eased") return easedWay("scalar", knots, pace, [0], [])?.way ?? null;
  return timedWay(
    { kind: "scalar", limits: { speed: null, acceleration: null }, tolerance: 0, time: 0 },
    { name: "keys", keys: knots }, pace, [0], [],
  )?.way ?? null;
}

/** One given value at its second. */
interface ITimedKey {
  /** `Infinity` for a key that never comes. */
  readonly second: number;
  readonly value: number;

  /** Rate per second, or `null` for the one that the keys beside it give. */
  readonly rate: number | null;
}
