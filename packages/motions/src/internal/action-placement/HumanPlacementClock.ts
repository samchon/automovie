import type {
  IAutoMovieIntentTiming,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

/** An authored timing projection. Only a measured trial can admit an action. */
export type HumanPlacementClock = (
  context: IAutoMovieMotionHumanActionContext,
) => IAutoMovieIntentTiming | undefined;
