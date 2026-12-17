import type { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { bracketedCrossing } from "../numeric-search/bracketedSearch/bracketedCrossing";

/**
 * Find the band clock in [0, turn) whose rail phase stands at the target's
 * position within one signed turn.
 *
 * Port bands and split edges both admit `phase(c) - phase(0)` as monotone
 * through exactly one turn in the direction of `sense`, so a bracketed search
 * on the reduced goal converges. Equal distances keep the lower clock, and an
 * upper clock that lands on the seam wraps to zero.
 */
export function invertConstructionRailPhase(
  phase: (clock: number) => number,
  sense: number,
  turn: number,
  target: number,
): number {
  const base: number = phase(0);
  const x: number = sense * (target - base);
  const goal: number = base + sense * (x - turn * Math.floor(x / turn));
  function past(clock: number): number {
    return sense * (phase(clock) - goal);
  }
  const { low, high }: AutoMovieCoreMath.IBracketedCrossingResult =
    bracketedCrossing({
      f: past,
      past: (value: number): boolean => value >= 0,
      low: 0,
      high: turn,
      tolerance: turn * 2 ** -200,
    });
  return Math.abs(past(low)) <= Math.abs(past(high)) ? low : high % turn;
}
