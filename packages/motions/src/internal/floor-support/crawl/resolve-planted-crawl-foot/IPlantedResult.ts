import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFrame,
} from "@automovie/interface";

import type { ICrawlTuckedFoot } from "../ICrawlTuckedFoot";

/**
 * The record of `IPlantedResult`'s site.
 */
export type IPlantedResult = {
  frame: IAutoMovieMotionHumanFrame;
  tucks: Record<AutoMovieHumanSide, ICrawlTuckedFoot>;
};
