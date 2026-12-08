import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanShuffleSpan } from "./IHumanShuffleSpan";

/** Ordered swing windows for one foot in the shuffle. */
export interface IHumanShuffleFootWindows {
  side: AutoMovieHumanSide;
  windows: readonly IHumanShuffleSpan[];
}
