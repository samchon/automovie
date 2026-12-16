import type { IAutoMovieMotionChannel } from "@automovie/interface";

import type { IMotionProjection } from "./IMotionProjection";

/** A channel write including the authored direction and both input clocks. */
export interface IMotionChannelAccess extends IMotionProjection {
  readonly type: "channel";
  readonly channel: IAutoMovieMotionChannel;
  readonly start: string;
  readonly end: string;
}
