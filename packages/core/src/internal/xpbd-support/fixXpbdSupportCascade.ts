import type { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";

/**
 * The rows that fix a solution's variables from `from` up to `to`.
 */
export function fixXpbdSupportCascade(
  solution: number[],
  from: number,
  to: number,
): AutoMovieCorePhysics.ISolveXpbdDualActiveSetRow[] {
  return solution.slice(from, to).map(
    (
      value: number,
      i: number,
    ): AutoMovieCorePhysics.ISolveXpbdDualActiveSetRow => ({
      indices: [from + i],
      weights: [1],
      value,
    }),
  );
}
