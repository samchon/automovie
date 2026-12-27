import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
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

  /** The number of the statement of the staging that has an address, or -1. */
  readonly statementAt: (address: IAutoMovieStagingAddress) => number;

  /** What pushes from outside for longer than a moment, and the bodies on which it acts. */
  readonly influences: readonly {
    readonly name: string;
    readonly during: IAutoMovieMotionInterval;
    readonly bodies: ReadonlySet<number>;
  }[];
}
