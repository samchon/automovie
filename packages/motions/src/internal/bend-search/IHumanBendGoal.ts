import type { IAutoMovieMotionHumanBend } from "@automovie/interface";

/** The world wrist point and optional world rotation. */
export type IHumanBendGoal = Pick<IAutoMovieMotionHumanBend.ISolve, "point" | "rotation">;
