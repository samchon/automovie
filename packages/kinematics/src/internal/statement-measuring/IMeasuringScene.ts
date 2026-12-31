import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IFrameScene } from "../frame-reading/IFrameScene";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { StatementAsk } from "./StatementAsk";
import type { prepareSolidOwners } from "./prepareSolidOwners";
import type { prepareSolidReader } from "./prepareSolidReader";

/**
 * The bodies at one pose, swept once for every statement that is read there.
 *
 * The columns are the unknowns: a root as three shifts in metres and three turns in
 * degrees, then its coordinates in their units.
 */
export interface IMeasuringScene {
  /** The pose. */
  readonly pose: IAutoMovieResolvedPose;

  /** What frames are placed from. */
  readonly placing: IFrameScene;

  /**
   * How each link that a frame reads moves with each freedom of its body, by the number of
   * the body and then of the link. Only bodies with unknowns are in it.
   */
  readonly moves: ReadonlyMap<number, ReadonlyMap<number, Float64Array>>;

  /** The unknowns of each body that has some. */
  readonly columns: readonly IMeasuringScene.IColumns[];

  /** Number of columns. */
  readonly width: number;

  /** Poses at other moments, by the number of the moment. They have no columns. */
  readonly kept: ReadonlyMap<number, IMeasuringScene>;

  /** The last sums of prescribed rates, by the derivative rows of this sweep. */
  readonly twists?: Map<Float64Array, IMeasuringScene.ITwist>;

  /** Shared only by the successive sweeps of one pose problem. */
  readonly heldValues?: Map<StatementAsk, Map<IMeasuringScene, {
    readonly value: Float64Array | null;
    readonly findings: readonly StagedFinding[];
  }>>;

  /** The solids that keep a distance, or `null`. */
  readonly solids: AutoMovieKinematicsStatementMeasuring.ISolids | null;

  /** The original pair numbers requested by one measured statement. */
  readonly selection?: IMeasuringScene.ISelection;

  /** The reader belongs only to these solids, even when the scene is copied. */
  readonly clearance?: {
    readonly solids: AutoMovieKinematicsStatementMeasuring.ISolids;
    readonly owner?: ReturnType<typeof prepareSolidOwners>;
    readonly reader: () => ReturnType<typeof prepareSolidReader>;
  };

  /** Direct body-indexed lookup into `columns`, when prepared by `sweepScene`. */
  readonly columnsByBody?: readonly (IMeasuringScene.IColumns | undefined)[];

  /** Direct body-indexed lookup into `pose.bodies`, when prepared by `sweepScene`. */
  readonly poseByBody?: readonly (IAutoMovieResolvedPose.IBody | undefined)[];

  /** Statements whose solid asks have only an upper bound (`least === -Infinity`). */
  readonly upperOnlySolids?: ReadonlySet<number>;
}

export namespace IMeasuringScene {
  /** Sums with what they were summed of besides the derivative rows. */
  export interface ITwist {
    readonly pose: IAutoMovieResolvedPose.IBody;
    readonly freedoms: Int32Array | undefined;
    readonly twist: Float64Array;
  }

  /** A measurement and its sweep share the same endpoints and pair order. */
  export interface ISelection {
    readonly statement: number;
    readonly solids: AutoMovieKinematicsStatementMeasuring.ISolids;
    readonly numbers: readonly number[];
    readonly owner?: ReturnType<typeof prepareSolidOwners>;
    /** Prepare only the ordered pairs whose two poses are available. */
    readonly reader?: (valid: readonly number[]) => ReturnType<typeof prepareSolidReader>;
  }

  /** Unknowns of one body. */
  export interface IColumns {
    /** Number of the body. */
    readonly body: number;

    /** First column. */
    readonly first: number;

    /** Number of each freedom in its body: the root is 0 to 5, then come the coordinates. */
    readonly freedoms: Int32Array;

    /** Optional dense membership mask (`1` for each freedom in `freedoms`), avoiding per-call `Set` allocation. */
    readonly freeMask?: Uint8Array;

    /** Scene columns on each attached link's chain, filled on the first read. */
    readonly chains?: Map<number, IChain>;
  }

  /** Only joint ancestry and the choice of unknowns determine these lists. */
  export interface IChain {
    /** Unknown columns in scene order. */
    readonly active: readonly number[];

    /** Remaining freedoms in body order, including stationary ones. */
    readonly prescribed: readonly number[];
  }
}
