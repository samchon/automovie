import type { IAutoMovieCompilerReader } from "../compiler";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { AutoMovieEnvironmentFindingKind } from "./AutoMovieEnvironmentFindingKind";
import type { IAutoMovieEnvironmentAnchor } from "./IAutoMovieEnvironmentAnchor";
import type { IAutoMovieEnvironmentGround } from "./IAutoMovieEnvironmentGround";

/**
 * Prepared rest geometry.
 *
 * O3DE TerrainSystem.cpp:583–613 separates a miss from
 * a height. Batch reads preserve individual results and request order.
 */
export interface IAutoMovieEnvironmentReader
  extends IAutoMovieCompilerReader<
    IAutoMovieEnvironmentGround.IPoint,
    IAutoMovieResult<IAutoMovieEnvironmentGround | null, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind>, null>
  > {
  /** Interned in request order. Pinocchio resolves frame ids before sampling. */
  readonly anchors: readonly IAutoMovieEnvironmentAnchor[];
}

/** Preparation reads only named projections and refuses unresolved names. */
export namespace IAutoMovieEnvironmentReader {
  /** Empty lists request no anchors or ground layers respectively. */
  export interface IRequest {
    /** Ordered distinct anchor paths to intern. */
    readonly anchors: readonly IAutoMovieEnvironmentAnchor["path"][];

    /** Layer ids for finite world XZ reads. An unprepared layer refuses. */
    readonly spaces: readonly string[];
  }
}
