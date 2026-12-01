import { TRAJECTORY_SWIVEL_STRIDES_ACCEPT } from "../internal/TRAJECTORY_SWIVEL_STRIDES_ACCEPT";

/*
 * The samples a fit's curves need as knots: the first and the last, and, between
 * two of them, the worst missed while any is missed by more than the swivel
 * chain's own acceptance. `misses` measures, for the curves through the knots
 * given, how far each sample is missed, degrees.
 */
export function prepareHumanFitKnots(
  count: number,
  misses: (knots: readonly number[]) => readonly number[],
): readonly number[] {
  function refine(knots: readonly number[]): readonly number[] {
    const missed: readonly number[] = misses(knots);
    const added: readonly number[] = knots.slice(1).flatMap(
      (to: number, k: number): readonly number[] => {
        const inside: readonly number[] = missed.slice(knots[k]! + 1, to);
        const worst: number = Math.max(-Infinity, ...inside);
        return worst <= TRAJECTORY_SWIVEL_STRIDES_ACCEPT
          ? []
          : [knots[k]! + 1 + inside.indexOf(worst)];
      },
    );
    return added.length === 0
      ? knots
      : refine(
          [...knots, ...added].sort((a: number, b: number): number => a - b),
        );
  }
  return refine(count === 1 ? [0] : [0, count - 1]);
}
