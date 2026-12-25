import type { IAutoMovieCompilerReader } from "../compiler";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { AutoMovieEnvironmentFindingKind } from "./AutoMovieEnvironmentFindingKind";
import type { IAutoMovieEnvironmentAnchor } from "./IAutoMovieEnvironmentAnchor";
import type { IAutoMovieEnvironmentGround } from "./IAutoMovieEnvironmentGround";

/**
 * Prepared rest geometry.
 *
 * Missing ground is distinguished from a zero height. Batch reads preserve
 * individual results and request order.
 */
export interface IAutoMovieEnvironmentReader
  extends IAutoMovieCompilerReader<
    IAutoMovieEnvironmentGround.IPoint,
    IAutoMovieResult<IAutoMovieEnvironmentGround | null, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind>, IAutoMovieEnvironmentGround | null>
  > {
  /** Interned in request order with frame identities resolved before sampling. */
  readonly anchors: readonly IAutoMovieEnvironmentAnchor[];
}

/** Preparation reads only named projections, and leaves out with a finding each name that is not there. */
export namespace IAutoMovieEnvironmentReader {
  /** Empty lists request no anchors or ground layers respectively. */
  export interface IRequest {
    /** Ordered distinct anchor paths to intern. One that is unknown or repeated has no entry in the answer. */
    readonly anchors: readonly IAutoMovieEnvironmentAnchor["path"][];

    /** Layer ids for finite world XZ reads. A read of any other layer answers no ground. */
    readonly spaces: readonly string[];
  }
}
