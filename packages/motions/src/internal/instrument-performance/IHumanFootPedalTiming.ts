import type { IAutoMovieMotionEvent } from "@automovie/interface";

import type { IHumanFootPedalStroke } from "./IHumanFootPedalStroke";

/** The held plate window and exact drive keys, in action seconds. */
export interface IHumanFootPedalTiming {
  strokes: readonly IHumanFootPedalStroke[];
  contactStart: number;
  contactEnd: number;
  events: readonly IAutoMovieMotionEvent[];
}
