import type { IAutoMovieMotionHumanBend } from "@automovie/interface";

/** The placed posture used to fit one or more wrist goals. */
export type IHumanBendPlaced = Pick<IAutoMovieMotionHumanBend.ISolve, "posture" | "trunk">;
