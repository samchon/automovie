import type {
  AutoMovieCompilerFindingKind,
} from "../compiler";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";
import type { IAutoMovieAffordance } from "./IAutoMovieAffordance";
import type { IAutoMovieCompiledModel } from "./IAutoMovieCompiledModel";
import type { IAutoMovieCompiledModelCavity } from "./IAutoMovieCompiledModelCavity";
import type { IAutoMovieCompiledModelPose } from "./IAutoMovieCompiledModelPose";
import type { IAutoMovieModelPart } from "./IAutoMovieModelPart";
import type { IAutoMovieModelProducts } from "./IAutoMovieModelProducts";

/**
 * One immutable model revision, with caller-owned workspace as in Pinocchio
 * Model and Data (model.cpp, checkData). No time clock. Refuse nonfinite,
 * unprepared or out-of-range coordinates. Failed preparation leaves earlier
 * readers valid. Each batch element equals its single read.
 */
export interface IAutoMovieModelReader {
  /** Return exactly the projection requested for this pose. */
  read<Request extends IAutoMovieModelReader.IRequest>(
    request: Request,
    cursor: IAutoMovieModelReader.ICursor,
  ): IAutoMovieResult<IAutoMovieModelReader.ISampleOf<Request>, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>, null>;

  /** Share transforms for equal states. Preserve request order and failures. */
  batch<const Requests extends readonly IAutoMovieModelReader.IRequest[]>(
    requests: Requests,
    cursor: IAutoMovieModelReader.ICursor,
  ): IAutoMovieModelReader.IBatch<Requests>;

  /** Frozen parent-first joint coordinates, even for site-only reads. */
  readonly joints: IAutoMovieModelProducts["joints"];
  /** Allocate independent writable transform buffers for this revision. */
  cursor(): IAutoMovieModelReader.ICursor;
}

export namespace IAutoMovieModelReader {
  /** A site read yields a frame even in a mixed batch. */
  export type ISampleOf<Request extends IRequest> = Extract<ISample, Pick<Request, "type">>;

  export type IBatch<Requests extends readonly IRequest[]> = {
    readonly [Index in keyof Requests]: IAutoMovieResult<
      ISampleOf<Requests[Index]>,
      IAutoMovieCompilerFinding<Finding>,
      null
    >;
  };

  /** Unsupported services and exhausted proofs remain distinguishable. */
  export type Finding = AutoMovieCompilerFindingKind | "service" | "uncertain" | "closure" | "contact";

  /** Caller owns the storage, the compiler owns its layout. */
  export interface ICursor {
    /** Mutable workspace for one read at a time. */
    readonly workspace: Float64Array;
  }

  /** Name exactly the tables and sites needed across the caller's reads. */
  export interface IPreparation {
    /** Empty selects only the joint table. */
    readonly tables: readonly IRequest["type"][];
    /** Named site subset. Empty selects no site. */
    readonly sites: readonly string[];
  }

  /** Joint id to coordinates in axis order and units. Unset leaders rest. */
  export type State = Readonly<Record<string, readonly number[]>>;

  /**
   * Pose-dependent operations. Site placement maps model metres to world
   * metres. Repose supplies model-space contact frames. A sweep interpolates
   * travel coordinates from start to end over unit phase.
   */
  export type IRequest =
    | { readonly type: "pose"; readonly state: State }
    | { readonly type: "state"; readonly state: State }
    | { readonly type: "site"; readonly state: State; readonly id: string; readonly placement: IAutoMovieTransform }
    | { readonly type: "span"; readonly state: State; readonly line: string }
    | { readonly type: "broken"; readonly state: State; readonly hit: IAutoMovieCompiledModel.IHit }
    | { readonly type: "repose"; readonly contacts: Readonly<Record<string, IAutoMovieTransform>> }
    | { readonly type: "cavity"; readonly state: State; readonly id: string; readonly load: IAutoMovieCompiledModelCavity.ILoad; readonly transfer: IAutoMovieVector3 | null }
    | { readonly type: "sweep"; readonly start: State; readonly end: State; readonly obstacles: readonly IAutoMoviePhysicalShape[] };

  /**
   * Resolved travel includes followers. Site frames are in world metres,
   * spans and posed parts in model metres. A null split indicates no break.
   * A null phase requires clearance over the entire run. Exhaustion refuses.
   */
  export type ISample =
    | { readonly type: "pose"; readonly state: State; readonly parts: readonly IAutoMovieModelPart[]; readonly affordances: readonly IAutoMovieAffordance[] }
    | { readonly type: "state"; readonly state: State }
    | { readonly type: "site"; readonly frame: IAutoMovieTransform }
    | { readonly type: "span"; readonly span: IAutoMovieCompiledModelPose.ILine }
    | { readonly type: "broken"; readonly split: IAutoMovieCompiledModel.ISplit | null }
    | { readonly type: "repose"; readonly model: IAutoMovieCompiledModel }
    | { readonly type: "cavity"; readonly room: IAutoMovieCompiledModelCavity.IRoom }
    | { readonly type: "sweep"; readonly phase: number | null };
}
