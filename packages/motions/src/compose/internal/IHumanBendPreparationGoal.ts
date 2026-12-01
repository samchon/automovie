import type { IAutoMovieMotionHumanBend } from "@automovie/interface";

/*
 * Variable fields of the existing bend request, after body/trunk/side are
 * fixed.
 */
export type IHumanBendPreparationGoal = Pick<IAutoMovieMotionHumanBend.ISolve, "point" | "rotation" | "fallback">;
