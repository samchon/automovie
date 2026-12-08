import type { IAutoMovieMotionHumanEntryState } from "@automovie/interface";

export type HeldEntry = Pick<
  IAutoMovieMotionHumanEntryState,
  "holds" | "holdSites" | "uses"
>;
