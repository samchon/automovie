/** Tumble down a staircase, or slide down it on the seat. */
export interface IAutoMovieMotionHumanStuntFallStairs {
  /** Discriminant: a stair fall. */
  kind: "stairs";

  /** Subject of the fixed stair prop. */
  stairs: string;

  /** A controlled slide on the seat instead of a tumble; a tumble when absent. */
  slide?: boolean;
}
