import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
  IAutoMovieStagedRelation,
  IAutoMovieStagingAddress,
} from "@automovie/interface";
import type { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { ICubicEvidence } from "../least-work/ICubicEvidence";

/** What every measure of one motion reads. */
export interface IMeasureContext {
  readonly staging: IAutoMovieResolvedStaging;
  readonly schedule: IAutoMovieResolvedSchedule;
  readonly motion: IAutoMovieStagedMotion;

  /** Last selection for each motion in this report. Poses and findings belong to their own requests. */
  readonly selected?: WeakMap<IAutoMovieStagedMotion, IMeasureContext.ISelection>;

  /** The played relation for a statement, if it produced one. */
  readonly relationAt?: (statement: number) => IAutoMovieStagedRelation | null;

  /** Prepare shared collision shapes once for the measures that need them. */
  readonly prepareSolids?: typeof AutoMoviePhysicsClearancePreparing.prepare;

  /** Raw ranges indexed once per report, by body, coordinate, start and derivative. */
  readonly ranges?: ReadonlyMap<string, ICubicEvidence>;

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

export namespace IMeasureContext {
  /** The body and mass selections of a prepared reader, independent of the frames that ask. */
  export interface ISelection {
    readonly named: readonly number[];
    readonly roots: Int32Array;
    readonly weighs: boolean;
    readonly read: (second: number, side: AutoMovieCompilerSide, stated?: boolean) => {
      readonly sweeps: readonly (AutoMovieKinematicsTreeSweep.ISweep | null)[];
      readonly relations: Int32Array;
    };
  }
}
