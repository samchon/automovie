import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";

/** Some frames on loose parts, followed through one movement. */
export interface ILooseFollowed {
  /** Seconds at which a stored state of their parts begins or ends. They stand in no order and may repeat. */
  readonly bends: readonly number[];

  /** Tells where the frames are at a second. One that has no place there has no entry. */
  readonly placeAt: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => readonly AutoMovieKinematicsFrameReading.ILoose[];
}
