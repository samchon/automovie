import type { IAutoMovieMotionHumanBend } from "@automovie/interface";

/** The fixed input shared by every wrist goal in a bend. */
export type IHumanBendFixed = Pick<
  IAutoMovieMotionHumanBend.ISolve,
  "body" | "side" | "fallback"
>;
