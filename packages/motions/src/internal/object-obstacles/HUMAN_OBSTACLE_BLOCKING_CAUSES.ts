import type { IAutoMovieMotionHumanObstacle } from "@automovie/interface";

/** Admitted physical reasons why a displayed person cannot pass an obstacle. */
export const HUMAN_OBSTACLE_BLOCKING_CAUSES = [
  "solid",
  "narrow",
  "headroom",
] as const satisfies readonly NonNullable<
  IAutoMovieMotionHumanObstacle.IBlock["cause"]
>[];
