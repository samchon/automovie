import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/** The prop reader and clock offset a fixed face is read through. */
export type ICoverWallContext = Pick<
  IAutoMovieMotionHumanActionContext,
  "prop" | "offset"
>;
