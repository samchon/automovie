import type { IAutoMovieMotionHumanPlacedAction } from "@automovie/interface";

/** The placement fields needed to authorize one prepared leading walk. */
export type IFollowSource = Pick<
  IAutoMovieMotionHumanPlacedAction,
  "subject" | "motion" | "offset" | "entryTime" | "end"
>;
