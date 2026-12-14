import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

export type Action = Pick<
  IAutoMovieMotionHumanSegment,
  "context" | "motion" | "offset" | "entryTime" | "end"
> & {
  transition?: Pick<
    IAutoMovieMotionHumanSegment.ITransition,
    "offset" | "duration" | "cut"
  >;
};
