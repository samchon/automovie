import type { IAutoMovieMotionHumanPreparedPosture } from "@automovie/interface";

/** A read with the channel demand that begins at this second. */
export interface IFollowDemand {
  time: number;
  read: IAutoMovieMotionHumanPreparedPosture["read"];
}
