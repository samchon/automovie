import type { IAutoMovieMotionHumanFormation } from "@automovie/interface";

/**
 * How many members the formation holds.
 * Parameter formation: The formation.
 * Returns: The sum of its blocks' counts.
 */
export function count(formation: IAutoMovieMotionHumanFormation): number {
  return formation.blocks.reduce(
    (sum: number, block: IAutoMovieMotionHumanFormation.IBlock): number =>
      sum + block.count,
    0,
  );
}
