import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";

/** What the rates of frames are bounded from. */
export interface IRateGround {
  /** The staging. */
  readonly staging: IAutoMovieResolvedStaging;

  /** The movement. */
  readonly pieces: readonly IAutoMovieResolvedPieces[];

  /** Where the frames of another movement are. */
  readonly tracks: readonly AutoMovieKinematicsFrameReading.ITrack[];

  /** Seconds within one piece of every curve above the frames. */
  readonly interval: IAutoMovieMotionInterval;

  /** The relations that hold over these seconds, or `null` when they are not given. */
  readonly relations: readonly AutoMovieKinematicsFrameReading.IRelation[] | null;

  /** How many links all ways to the frames have in common at their begin. The last of them gives the axes. */
  readonly common: number;

  /** Place from which places are measured, in the world when there is no common link and 0 otherwise. */
  readonly from: IAutoMovieVector3;
}
