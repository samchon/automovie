import type { IAutoMovieMotionHumanTurnOver } from "@automovie/interface";

/**
 * The named lying positions' turns about the long axis, degrees
 * (`IAutoMovieMotionHumanPose.ILying.turn`).
 */
export const TURNS: Readonly<Record<IAutoMovieMotionHumanTurnOver.Position, number>> =
  {
    supine: 0,
    lateralLeft: 90,
    prone: 180,
    lateralRight: -90,
  };
