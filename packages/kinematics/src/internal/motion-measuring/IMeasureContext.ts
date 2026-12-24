import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";

/** What every measure of one motion reads. */
export interface IMeasureContext {
  readonly staging: IAutoMovieResolvedStaging;
  readonly schedule: IAutoMovieResolvedSchedule;
  readonly motion: IAutoMovieStagedMotion;

  /** The curves of the motion as pieces of each body, one entry for each placement. */
  readonly pieces: readonly IAutoMovieResolvedPieces[];

  /** Where the frames of another movement are that a statement names. */
  readonly tracks: readonly AutoMovieKinematicsFrameReading.ITrack[];

  /**
   * The motion before its corrections, against which the report compares what was played.
   * `null` when it is not known.
   */
  readonly laid: IAutoMovieStagedMotion | null;
}
