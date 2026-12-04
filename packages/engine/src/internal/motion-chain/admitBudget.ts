import type { IAutoMovieMotionChain } from "@automovie/interface";

/**
 * Refuse a budget that is not a whole number of passes from 1, or a negative
 * or non-finite tolerance.
 */
export function admitBudget(solver: IAutoMovieMotionChain.ISolver): void {
  if (!Number.isInteger(solver.iterations) || solver.iterations < 1)
    throw new RangeError(
      `A chain solve's budget must be a whole number of passes from 1, not ${solver.iterations}`,
    );
  if (!(solver.tolerance >= 0 && Number.isFinite(solver.tolerance)))
    throw new RangeError(
      `A chain solve's tolerance must be from 0, not ${solver.tolerance}`,
    );
}
