import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStaging,
  IAutoMovieRigMass,
} from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IFrameScene } from "../frame-reading/IFrameScene";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { StatementAsk } from "./StatementAsk";

/** Everything that stays while a pose of one second is searched. */
export interface IMeasuringGround {
  /** The staging that was read. */
  readonly staging: IAutoMovieResolvedStaging;

  /** The second. */
  readonly second: number;

  /** From which side it is read. */
  readonly side: AutoMovieCompilerSide;

  /** The second of each moment. */
  readonly seconds: Float64Array;

  /** What each statement asks, by its number. */
  readonly asks: ReadonlyMap<number, readonly StatementAsk[]>;

  /** What frames are placed from beside the links of the pose. */
  readonly placing: Omit<IFrameScene, "links">;

  /** Poses at other moments, by the number of the moment. */
  readonly kept: ReadonlyMap<number, IMeasuringScene>;

  /** Kept frame comparisons for the lifetime of the current pose search. */
  readonly heldValues?: NonNullable<IMeasuringScene["heldValues"]>;

  /** Column paths depend on the order of the unknowns, never on the current rates. */
  readonly paths?: {
    readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];
    readonly bodies: Map<number, Map<number, IMeasuringScene.IChain>>;
  };

  /** The solids that keep a distance, or `null`. */
  readonly solids: AutoMovieKinematicsStatementMeasuring.ISolids | null;

  /** Present for the pairs of one measured statement, including an empty selection. */
  readonly selection?: IMeasuringScene.ISelection;

  /** Shared across poses of this ground, first prepared on a valid request. */
  readonly clearance?: NonNullable<IMeasuringScene["clearance"]> & {
    /** Original bindings, so a replacement reader or owner still sees every probe. */
    readonly original?: NonNullable<IMeasuringScene["clearance"]>;
  };

  /** What was left out or assumed, which is the same at every pose. */
  readonly findings: readonly StagedFinding[];

  /** Precomputed immutable link masses per body index for repeated pose sweeps. */
  readonly masses?: ReadonlyMap<number, readonly IAutoMovieRigMass[]>;

  /** Precomputed per-body sorted link lists and mass flags, keyed by the exact `asks` reference. */
  readonly sweepPlan?: {
    readonly asks: ReadonlyMap<number, readonly StatementAsk[]>;
    readonly bodies: readonly (IMeasuringGround.ISweepBody | undefined)[];
  };

  /** Statements whose solid asks have only an upper bound (`least === -Infinity`). */
  readonly upperOnlySolids?: ReadonlySet<number>;
}

export namespace IMeasuringGround {
  /** Immutable per-body sweep inputs derived once per `IMeasuringGround`. */
  export interface ISweepBody {
    readonly asked: Int32Array;
    readonly wantsMass: boolean;
  }
}
