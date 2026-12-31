import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
  IAutoMovieStagedRelation,
  IAutoMovieStagingAddress,
  IAutoMovieWorkObserver,
} from "@automovie/interface";
import type { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { ICubicEvidence } from "../least-work/ICubicEvidence";
import type { prepareWeights } from "../tree-sweep/prepareWeights";
import type { addEventCuts } from "./addEventCuts";
import type { prepareBearingMeasure } from "./prepareBearingMeasure";
import type { prepareFrameReaders } from "./prepareFrameReaders";

/** What every measure of one motion reads. */
export interface IMeasureContext {
  readonly staging: IAutoMovieResolvedStaging;
  readonly schedule: IAutoMovieResolvedSchedule;
  readonly motion: IAutoMovieStagedMotion;

  /** Charged before each reading of this request. It changes no answer. */
  readonly work?: IAutoMovieWorkObserver;

  /** A derived context can replace the motion or pieces. Keep its contact reads separate. */
  readonly bearings?: WeakMap<IMeasureContext, ReturnType<typeof prepareBearingMeasure>>;

  /** Append the events of the selected bodies in their order in this motion. */
  readonly eventCuts?: ReturnType<typeof addEventCuts.prepare>;

  /** Prepare the bodies of a frame for this report's played or laid motion. */
  readonly selectBodies?: ReturnType<typeof prepareFrameReaders>;

  /** Weighs the links of each rig once, for all measures of this report. */
  readonly weigh?: ReturnType<typeof prepareWeights>;

  /** The played relation for a statement, if it produced one. */
  readonly relationAt?: (statement: number) => IAutoMovieStagedRelation | null;

  /** Prepare shared collision shapes once for the measures that need them. */
  readonly prepareSolids?: ReturnType<typeof AutoMoviePhysicsClearancePreparing.prepareSelections>;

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
