import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IHumanInputSpeed } from "./IHumanInputSpeed";

/*
 * A span of a motion over which frames' travel is bounded.
 */
export interface IHumanTravelSpan {
  /* The body. */
  body: IAutoMovieMotionHumanBody;

  /* The motion's tracks. */
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[];

  /* The inputs that move; one left out is still. */
  speeds: readonly IHumanInputSpeed[];

  /* The posture at `from`, its joints all written. */
  posture: IAutoMovieMotionHumanPosture;

  /* The span's first second. */
  from: number;

  /* The span's last second. */
  to: number;
}
