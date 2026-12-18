import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * The hanging arms before they are solved. Their own solve
 * (`AutoMovieMotionHumanBend.hanging`) reads none.
 */
export const UNHUNG: IAutoMovieMotionHumanBody["hanging"] = {
  left: null,
  right: null,
};
