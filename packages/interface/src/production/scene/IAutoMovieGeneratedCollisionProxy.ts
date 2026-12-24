import type { IAutoMovieGeneratedCollisionProxyBoxV1 } from "./IAutoMovieGeneratedCollisionProxyBoxV1";
import type { IAutoMovieGeneratedCollisionProxyCapsuleV1 } from "./IAutoMovieGeneratedCollisionProxyCapsuleV1";

/**
 * Explicit intended collision primitive retained in external-model provenance.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export type IAutoMovieGeneratedCollisionProxy =
  | IAutoMovieGeneratedCollisionProxyCapsuleV1
  | IAutoMovieGeneratedCollisionProxyBoxV1;

/** Named shapes of `IAutoMovieGeneratedCollisionProxy`. */
export namespace IAutoMovieGeneratedCollisionProxy {
  /**
   * The `parameters` of the `recipe: "capsule-v1"` variant of
   * `IAutoMovieGeneratedCollisionProxy`.
   */
  export interface ICapsuleV1Parameters {
    /** Capsule and cylindrical-body radius in meters. */
    radius: number;

    /** Cylindrical-body height excluding spherical caps, in meters. */
    height: number;
  }

  /**
   * The `parameters` of the `recipe: "box-v1"` variant of
   * `IAutoMovieGeneratedCollisionProxy`.
   */
  export interface IBoxV1Parameters {
    /** Full local-X extent in meters. */
    width: number;

    /** Full local-Y extent in meters. */
    height: number;

    /** Full local-Z extent in meters. */
    depth: number;
  }
}
