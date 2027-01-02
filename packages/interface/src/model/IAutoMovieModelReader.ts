import type { AutoMovieCompilerFindingKind } from "../compiler";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { IAutoMovieModelBrokenRequest } from "./IAutoMovieModelBrokenRequest";
import type { IAutoMovieModelBrokenSample } from "./IAutoMovieModelBrokenSample";
import type { IAutoMovieModelCavityRequest } from "./IAutoMovieModelCavityRequest";
import type { IAutoMovieModelCavitySample } from "./IAutoMovieModelCavitySample";
import type { IAutoMovieModelCrossingsRequest } from "./IAutoMovieModelCrossingsRequest";
import type { IAutoMovieModelCrossingsSample } from "./IAutoMovieModelCrossingsSample";
import type { IAutoMovieModelDirectionRequest } from "./IAutoMovieModelDirectionRequest";
import type { IAutoMovieModelDirectionSample } from "./IAutoMovieModelDirectionSample";
import type { IAutoMovieModelDistanceRequest } from "./IAutoMovieModelDistanceRequest";
import type { IAutoMovieModelDistanceSample } from "./IAutoMovieModelDistanceSample";
import type { IAutoMovieModelExtentRequest } from "./IAutoMovieModelExtentRequest";
import type { IAutoMovieModelExtentSample } from "./IAutoMovieModelExtentSample";
import type { IAutoMovieModelGapRequest } from "./IAutoMovieModelGapRequest";
import type { IAutoMovieModelGapSample } from "./IAutoMovieModelGapSample";
import type { IAutoMovieModelJointState } from "./IAutoMovieModelJointState";
import type { IAutoMovieModelMeshRequest } from "./IAutoMovieModelMeshRequest";
import type { IAutoMovieModelMeshSample } from "./IAutoMovieModelMeshSample";
import type { IAutoMovieModelPoseRequest } from "./IAutoMovieModelPoseRequest";
import type { IAutoMovieModelPoseSample } from "./IAutoMovieModelPoseSample";
import type { IAutoMovieModelProducts } from "./IAutoMovieModelProducts";
import type { IAutoMovieModelReposeRequest } from "./IAutoMovieModelReposeRequest";
import type { IAutoMovieModelReposeSample } from "./IAutoMovieModelReposeSample";
import type { IAutoMovieModelSiteExtentRequest } from "./IAutoMovieModelSiteExtentRequest";
import type { IAutoMovieModelSiteExtentSample } from "./IAutoMovieModelSiteExtentSample";
import type { IAutoMovieModelSiteRequest } from "./IAutoMovieModelSiteRequest";
import type { IAutoMovieModelSiteSample } from "./IAutoMovieModelSiteSample";
import type { IAutoMovieModelSolidsRequest } from "./IAutoMovieModelSolidsRequest";
import type { IAutoMovieModelSolidsSample } from "./IAutoMovieModelSolidsSample";
import type { IAutoMovieModelSpanRequest } from "./IAutoMovieModelSpanRequest";
import type { IAutoMovieModelSpanSample } from "./IAutoMovieModelSpanSample";
import type { IAutoMovieModelSweepRequest } from "./IAutoMovieModelSweepRequest";
import type { IAutoMovieModelSweepSample } from "./IAutoMovieModelSweepSample";

/**
 * Read one retained model independently of time.
 *
 * The compiler owns the workspace. A coordinate past the stop of its joint is told and
 * read as asked. A joint that is unknown, or that another one drives, is told and left
 * out, and the others stand as asked. The value is null only where nothing can be read:
 * at a nonfinite number, or of a table, site or part that was not prepared.
 * Earlier readers survive failed preparations.
 * Each batch element has the result of the corresponding single read.
 */
export interface IAutoMovieModelReader {
  /** Return exactly the projection requested for this pose. */
  read<Request extends IAutoMovieModelReader.IRequest>(
    request: Request,
  ): IAutoMovieResult<IAutoMovieModelReader.ISampleOf<Request>, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
    IAutoMovieModelReader.ISampleOf<Request> | null>;

  /** Share transforms for equal states. Preserve request order and failures. */
  batch<const Requests extends readonly IAutoMovieModelReader.IRequest[]>(
    requests: Requests,
  ): IAutoMovieModelReader.IBatch<Requests>;

  /** Frozen parent-first joint coordinates, even for site-only reads. */
  readonly joints: IAutoMovieModelProducts["joints"];
}

export namespace IAutoMovieModelReader {
  /** A site read yields a frame even in a mixed batch. */
  export type ISampleOf<Request extends IAutoMovieModelReader.IRequest> = Extract<IAutoMovieModelReader.ISample, Pick<Request, "type">>;

  export type IBatch<Requests extends readonly IAutoMovieModelReader.IRequest[]> = {
    readonly [Index in keyof Requests]: IAutoMovieResult<
      IAutoMovieModelReader.ISampleOf<Requests[Index]>,
      IAutoMovieCompilerFinding<Finding>,
      IAutoMovieModelReader.ISampleOf<Requests[Index]> | null
    >;
  };

  /**
   * Unsupported services and exhausted proofs remain distinguishable.
   *
   * `missed` is a value that comes as near to the declaration as it can and tells
   * by how much it differs. `undecided` is a declaration that leaves two ways open,
   * of which one is taken, and `conflict` one that states two things that
   * cannot both hold. `missing` names a value that nothing states, and what was
   * assumed for it.
   */
  export type Finding =
    | AutoMovieCompilerFindingKind
    | "stale"
    | "service" | "uncertain" | "closure" | "contact" | "stretch"
    | "missed" | "undecided" | "conflict" | "missing";

  /** Name exactly the tables and sites needed across the caller's reads. */
  export interface IPreparation {
    /** Empty selects only the joint table. */
    readonly tables: readonly IAutoMovieModelReader.IRequest["type"][];
    /** Named site subset. Empty selects no site. */
    readonly sites: readonly string[];
    /**
     * For a prepared pose, return the scene's affordances in scene order at
     * the same state. Match each remapped name to its original occurrence and
     * joint or site, preserving the scene metadata and ordered findings.
     * Project partial poses in the same order and keep a null result null.
     * Omission keeps model affordances. This leaves the selected tables
     * and named site subset unchanged, requires no mass properties and
     * has no effect without a pose table.
     */
    readonly poseAffordances?: "scene";
  }

  /** Joint id to coordinates in axis order and units. Unset leaders rest. */
  export type IState = Readonly<Record<string, readonly number[]>>;

  /**
   * Pose-dependent operations.
   *
   * Site placement maps model metres to world
   * metres. Repose supplies model-space contact frames. A sweep interpolates
   * travel coordinates from start to end over unit phase.
   */
  export type IRequest =
    | IAutoMovieModelPoseRequest
    | IAutoMovieModelSiteExtentRequest
    | IAutoMovieModelSolidsRequest
    | IAutoMovieModelJointState
    | IAutoMovieModelSiteRequest
    | IAutoMovieModelDirectionRequest
    | IAutoMovieModelDistanceRequest
    | IAutoMovieModelGapRequest
    | IAutoMovieModelMeshRequest
    | IAutoMovieModelCrossingsRequest
    | IAutoMovieModelSpanRequest
    | IAutoMovieModelExtentRequest
    | IAutoMovieModelBrokenRequest
    | IAutoMovieModelReposeRequest
    | IAutoMovieModelCavityRequest
    | IAutoMovieModelSweepRequest;

  export type ISample =
    | IAutoMovieModelPoseSample
    | IAutoMovieModelSiteExtentSample
    | IAutoMovieModelSolidsSample
    | IAutoMovieModelJointState
    | IAutoMovieModelSiteSample
    | IAutoMovieModelDirectionSample
    | IAutoMovieModelDistanceSample
    | IAutoMovieModelGapSample
    | IAutoMovieModelMeshSample
    | IAutoMovieModelCrossingsSample
    | IAutoMovieModelSpanSample
    | IAutoMovieModelExtentSample
    | IAutoMovieModelBrokenSample
    | IAutoMovieModelReposeSample
    | IAutoMovieModelCavitySample
    | IAutoMovieModelSweepSample;
}
