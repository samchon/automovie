import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IMeasureOpen } from "./IMeasureOpen";

/** Places frames of a motion in the world with their velocities. */
export interface IFramePlayer {
  readonly place: (
    frames: readonly IAutoMovieResolvedFrame[],
    second: number,
    side: AutoMovieCompilerSide,
  ) => readonly AutoMovieKinematicsFrameReading.IPlaced[] | IMeasureOpen;
}
