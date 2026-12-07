import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { ISockSight } from "./ISockSight";
import type { ISockTimes } from "./ISockTimes";

/** The cues and passage-frame readings the passage check needs. */
export interface ISockPassage extends Pick<
  ISockTimes,
  "ready" | "opening" | "clear"
> {
  /** The end of the foot's retreat, or zero without one. */
  approach: number;

  /** The cuff plane's least depth over the passage. */
  first: number;

  /** The cuff plane's greatest depth over the passage. */
  last: number;

  /** Place the displayed foot at a posture. */
  sight(posture: IAutoMovieMotionHumanPosture): ISockSight;
}
