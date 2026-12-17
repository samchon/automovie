import type { IAutoMovieMotionHumanFreedomChoice } from "@automovie/interface";

import { HUMAN_FREEDOM_CHOICE_EXACT } from "./HUMAN_FREEDOM_CHOICE_EXACT";
import { HUMAN_FREEDOM_CHOICE_FITS } from "./HUMAN_FREEDOM_CHOICE_FITS";
import { HUMAN_FREEDOM_CHOICE_REFINE } from "./HUMAN_FREEDOM_CHOICE_REFINE";
import type { IChosenA } from "./IChosenA";
import type { IChosenB } from "./IChosenB";
import type { IChosenFirst } from "./IChosenFirst";
import type { IChosenS } from "./IChosenS";
import type { IChosenSearchResult } from "./IChosenSearchResult";
import type { IChosenSeedsItem } from "./IChosenSeedsItem";

/**
 * Choose a pose's values.
 * Parameter problem: The tried values, the freedoms and the judge.
 * Returns: The chosen values and their worst miss.
 * When no values are tried.
 */
export function humanFreedomChoiceChosen(
  problem: IAutoMovieMotionHumanFreedomChoice.IProblem,
): IAutoMovieMotionHumanFreedomChoice.IChoice {
  const { tried, freedoms, judge } = problem;
  if (tried.length === 0) throw new Error("A pose has no candidate");
  function within(values: readonly number[]): number[] {
    return values.map((v: number, i: number): number => {
      const freedom: IAutoMovieMotionHumanFreedomChoice.IFreedom =
        freedoms[i]!;
      if (freedom.kind === "bounded")
        return Math.min(freedom.greatest, Math.max(freedom.least, v));
      const p: number = freedom.period;
      const r: number = ((v % p) + p) % p;
      return r > p / 2 ? r - p : r;
    });
  }

  // The worst miss of a candidate, read until it cannot beat `least`.
  function worst(values: readonly number[], least: number): number {
    let most: number = 0;
    for (const missed of judge(values)) {
      most = Math.max(most, missed);
      if (most >= least - HUMAN_FREEDOM_CHOICE_EXACT) break;
    }
    return most;
  }

  let best: number[] = within(tried[0]!);
  let least: number = Infinity;
  const seeds: IChosenSeedsItem[] = [];
  for (const values of tried) {
    if (least <= HUMAN_FREEDOM_CHOICE_EXACT) break;
    const v: number[] = within(values);
    const missed: number = worst(v, least);
    seeds.push({ values: v, miss: missed });
    if (missed < least - HUMAN_FREEDOM_CHOICE_EXACT) {
      least = missed;
      best = v;
    }
  }

  // The pattern search from one start, its steps judged against the
  // start's own trajectory, the budget shared by every start.
  function search(
    start: number[],
    missed: number,
    shares: readonly number[],
    spent: number,
  ): IChosenSearchResult {
    let fits: number = spent;
    let here: number[] = start;
    let low: number = missed;
    for (const share of shares)
      for (let moved: boolean = true; moved; ) {
        moved = false;
        for (let d: number = 0; d < here.length && !moved; d++)
          for (const sign of [1, -1]) {
            const step: number = freedoms[d]!.step;
            if (
              low <= HUMAN_FREEDOM_CHOICE_EXACT ||
              fits >= HUMAN_FREEDOM_CHOICE_FITS ||
              step === 0
            )
              break;
            const v: number[] = within(
              here.map((x: number, i: number): number =>
                i === d ? x + sign * share * step : x,
              ),
            );
            if (v[d] === here[d]) continue;
            fits++;
            const miss: number = worst(v, low);
            if (miss < low - HUMAN_FREEDOM_CHOICE_EXACT) {
              low = miss;
              here = v;
              moved = true;
              break;
            }
          }
      }
    return { values: here, miss: low, fits };
  }

  // A fitted body's miss over a freedom has many local least points (an
  // arm reaching a turned hat's crown holds exactly at one turn and misses
  // by a fifth of a metre 15 degrees away), so while nothing holds exactly
  // and the budget lasts the search starts again from each other tried
  // value, least missed first: a multistart local search (Marti,
  // "Multi-start methods", Handbook of Metaheuristics, 2003). A restart
  // refines inside its own value's half step, from half the step, since
  // the values a step away were tried themselves, and a value a finished
  // search ended within half a step of is not restarted.
  const ended: number[][] = [];
  function near(a: readonly number[], b: readonly number[]): boolean {
    return a.every((x: number, i: number): boolean => {
      const freedom: IAutoMovieMotionHumanFreedomChoice.IFreedom =
        freedoms[i]!;
      const gap: number = Math.abs(x - b[i]!);
      return (
        (freedom.kind === "wrapped"
          ? Math.min(gap, freedom.period - gap)
          : gap) <
        Math.abs(freedom.step) / 2
      );
    });
  }

  // The least missed tried value starts first, as the single search did.
  const first: IChosenFirst = {
    values: best,
    miss: least,
  };
  let fits: number = 0;
  for (const seed of [
    first,
    ...seeds
      .filter((s: IChosenS): boolean => s.values !== best)
      .sort((a: IChosenA, b: IChosenB): number => a.miss - b.miss),
  ]) {
    if (
      least <= HUMAN_FREEDOM_CHOICE_EXACT ||
      fits >= HUMAN_FREEDOM_CHOICE_FITS
    )
      break;
    if (ended.some((end: number[]): boolean => near(seed.values, end)))
      continue;
    const found: IChosenSearchResult = search(
      seed.values,
      seed.miss,
      seed === first
        ? HUMAN_FREEDOM_CHOICE_REFINE
        : HUMAN_FREEDOM_CHOICE_REFINE.slice(1),
      fits,
    );
    fits = found.fits;
    ended.push(found.values);
    if (found.miss < least - HUMAN_FREEDOM_CHOICE_EXACT) {
      least = found.miss;
      best = found.values;
    }
  }
  return { values: best, miss: least };
}
