import type { IAutoMovieRootSearch } from "@automovie/interface";

import { bracketedRootSearch } from "../numeric-search/bracketedSearch/bracketedRootSearch";
import type { ISettledSweepVolume } from "./ISettledSweepVolume";
import { SETTLE_SWEEP_VOLUME_ROUNDS } from "./SETTLE_SWEEP_VOLUME_ROUNDS";
import { SETTLE_SWEEP_VOLUME_TOLERANCE } from "./SETTLE_SWEEP_VOLUME_TOLERANCE";

/**
 * Continue the secant search after measuring the unit-factor trial.
 *
 * Where the secant does not settle in its rounds, the target is bracketed by
 * doubling or halving the factor and searched there. Where no factor reaches the
 * target, the trial with the nearest volume is returned. A trial farther from the
 * unit factor replaces one that is nearer to it only for a gain above the
 * tolerance. The last trial is the returned factor.
 */
export function settleVolumeFromUnitTrial(
  target: number,
  unitVolume: number,
  volume: (factor: number) => number,
): ISettledSweepVolume {
  const permitted: number = SETTLE_SWEEP_VOLUME_TOLERANCE * target;
  const trials: ISettledSweepVolume[] = [];
  function trial(factor: number): number {
    const v: number = volume(factor);
    trials.push({ factor, volume: v, kept: Math.abs(v - target) <= permitted });
    return v;
  }
  function last(): ISettledSweepVolume {
    return trials[trials.length - 1]!;
  }

  let a: number = 1;
  let va: number = unitVolume;
  let b: number = Math.sqrt(target / va);
  let vb: number = trial(b);
  for (let round: number = 0; round < SETTLE_SWEEP_VOLUME_ROUNDS; ++round) {
    if (last().kept) return last();
    if (vb === va) break;
    const next: number = b + ((target - vb) * (b - a)) / (vb - va);
    a = b;
    va = vb;
    b = next > 0 ? next : b / 2;
    vb = trial(b);
  }
  if (last().kept) return last();

  let low: number = 1;
  let high: number = 1;
  for (let reached: number = unitVolume; reached > target; ) {
    high = low;
    low /= 2;
    const v: number = trial(low);
    if (!(v < reached)) return nearest();
    reached = v;
  }
  for (let reached: number = unitVolume; reached < target; ) {
    low = high;
    high *= 2;
    const v: number = trial(high);
    if (!(v > reached)) return nearest();
    reached = v;
  }
  const found: IAutoMovieRootSearch = bracketedRootSearch(
    (factor: number): number => {
      const v: number = trial(factor);
      return last().kept ? 0 : v - target;
    },
    low,
    high,
    4 * Number.EPSILON * low,
    1024,
  );
  if (found.success) trial(found.value);
  return last().kept ? last() : nearest();

  /** Try the nearest volume again, so that it is the last. */
  function nearest(): ISettledSweepVolume {
    let best: ISettledSweepVolume = {
      factor: 1,
      volume: unitVolume,
      kept: false,
    };
    let miss: number = Math.abs(unitVolume - target);
    for (const each of trials.slice().sort((x, y) => apart(x) - apart(y))) {
      const now: number = Math.abs(each.volume - target);
      if (
        !(miss - now >
        Math.max(permitted, SETTLE_SWEEP_VOLUME_TOLERANCE * miss))
      )
        continue;
      best = each;
      miss = now;
    }
    volume(best.factor);
    return best;
  }
}

/** How many times larger or smaller than the unit factor a trial is. */
function apart({ factor }: ISettledSweepVolume): number {
  return Math.max(factor, 1 / factor);
}
