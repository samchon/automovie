/**
 * Prepare a knot's own time scale, seconds.
 *
 * It is the mean of its neighbouring segments, or the one segment at an end.
 * Its velocity and acceleration are the subproblem's variables times it, once
 * and twice (`prepareWeights`).
 *
 * @param knots The knots' seconds.
 * @returns The reader of the scale at a knot.
 */
export function prepareHumanArmKnotSpan(
  knots: readonly number[],
): (k: number) => number {
  const n: number = knots.length;
  const spans: readonly number[] = knots.map(
    (time: number, k: number): number => {
      const before: number = k > 0 ? time - knots[k - 1]! : 0;
      const after: number = k + 1 < n ? knots[k + 1]! - time : 0;
      return k > 0 && k + 1 < n ? (before + after) / 2 : before + after;
    },
  );
  return (k: number): number => spans[k]!;
}
