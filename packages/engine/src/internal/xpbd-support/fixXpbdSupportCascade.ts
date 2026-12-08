import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

/**
 * The rows that fix a solution's variables from `from` up to `to`.
 */
export function fixXpbdSupportCascade(
  solution: number[],
  from: number,
  to: number,
): AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] {
  return solution.slice(from, to).map(
    (
      value: number,
      i: number,
    ): AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow => ({
      indices: [from + i],
      weights: [1],
      value,
    }),
  );
}
