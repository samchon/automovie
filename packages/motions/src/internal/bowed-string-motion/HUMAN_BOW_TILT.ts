import type { IAutoMovieMotionHumanBowViolinParams } from "@automovie/interface";

/** Provisional local tilt in degrees for each outer string. */
export const HUMAN_BOW_TILT: Readonly<
  Record<IAutoMovieMotionHumanBowViolinParams["string"], number>
> = {
  string1: -12,
  string4: 12,
};
