import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

/** What a frame read takes of a placed action. */
export type IHumanFrameSegment = Pick<
  IAutoMovieMotionHumanSegment,
  "entryTime" | "end" | "composed"
>;
