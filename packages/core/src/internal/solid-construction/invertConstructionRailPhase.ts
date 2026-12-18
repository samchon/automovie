import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { bracketedCrossing } from "../numeric-search/bracketedSearch/bracketedCrossing";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";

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
  const goal: number =
    base + sense * positiveModulo(sense * (target - base), turn);
  function past(clock: number): number {
    return sense * (phase(clock) - goal);
  }
  // Which of two adjacent clocks is returned depends on the probes that
  // rounding noise decides, so the reading carries the side alone and the
  // search stays on bisection.
  const { low, high }: AutoMovieCoreMath.IBracketedCrossingResult =
    bracketedCrossing({
      f: (clock: number): number => (past(clock) < 0 ? 0 : 1),
      past: (value: number): boolean => value > 0,
      low: 0,
      high: turn,
      known: { low: 0, high: 1 },
      tolerance: turn * powBinary64(2, -200),
    });
  return Math.abs(past(low)) <= Math.abs(past(high)) ? low : high % turn;
}
