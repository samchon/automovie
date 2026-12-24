import type {
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
} from "../export";
import type {
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshPartSkin,
  IAutoMovieMeshSkin,
} from "../model";
import type { IAutoMovieFilmDeliveryPlan } from "./IAutoMovieFilmDeliveryPlan";

/**
 * Bind an export request to an acquired, immutable source.
 *
 * Refuse a different revision. Include captureBytes in the budget. The caller
 * holds the lease until every derived plan is released, including refinements.
 */
export interface IAutoMovieFilmDeliveryGeneration {
  readonly type: "generation";
  readonly generation: IAutoMovieExportSource.IGeneration;
  readonly request: IAutoMovieExportRequest;
  /**
   * Destination addresses after mesh splitting and resource sharing, in the order of
   * the source channels. A channel that the file cannot hold has none.
   *
   * A spot cone addresses the selected light's outerConeAngle. The compiler
   * uses target.spotPenumbra to derive innerConeAngle on the same light.
   * Both share one source clock and residual assessment. Emit the outer
   * channel first, then the inner channel.
   */
  readonly bindings: readonly IAutoMovieFilmDeliveryPlan.IBinding[];
  /** Static bindings before byte conversion. Check them against the retained generation. */
  readonly resources: readonly IAutoMovieFilmDeliveryPlan.IResource[];
  /** Compare packed and source influences at the same retained capture probes. */
  readonly influences?: readonly IAutoMovieFilmDeliveryGeneration.IInfluence[];
}

export namespace IAutoMovieFilmDeliveryGeneration {
  /** One mesh occurrence and its destination skin, in vertex order. */
  export interface IInfluence {
    /** Document key in the bound node resource paths. */
    readonly document: string;
    /**
     * Mesh node index within this document.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly node: number;
    /** Node indices in skin palette order. */
    readonly joints: readonly number[];
    /** Packed inverse bind matrices in the same palette order. */
    readonly inverse: Float32Array;
    /** Packed xyz metres before morphs or skinning. */
    readonly positions: Float32Array;
    readonly targets?: readonly IAutoMovieMeshMorphTarget[];
    /** Original influences on the same vertices before packing. */
    readonly source: IAutoMovieMeshSkin | IAutoMovieMeshPartSkin;
    /** Four joint slots per vertex in each destination set. */
    readonly indices: readonly (Uint8Array | Uint16Array)[];
    /** Four matching coefficients per vertex in each destination set. */
    readonly weights: readonly Float32Array[];
  }
}
