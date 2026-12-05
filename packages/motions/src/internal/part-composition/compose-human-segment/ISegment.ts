import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

/** A placed action before it is composed. */
export type ISegment = Omit<IAutoMovieMotionHumanSegment, "composed">;
