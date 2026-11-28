/** Explicit intended collision primitive retained in external-model provenance. */
export type IAutoMovieGeneratedCollisionProxy =
  | IAutoMovieGeneratedCollisionProxy.ICapsuleV1
  | IAutoMovieGeneratedCollisionProxy.IBoxV1;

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

  /** The `recipe: "capsule-v1"` variant of `IAutoMovieGeneratedCollisionProxy`. */
  export interface ICapsuleV1 {
    /** Capsule used by deterministic collision and mass queries. */
    recipe: "capsule-v1";

    /** Positive radius and cylindrical-body height in production meters. */
    parameters: IAutoMovieGeneratedCollisionProxy.ICapsuleV1Parameters;
  }

  /** The `recipe: "box-v1"` variant of `IAutoMovieGeneratedCollisionProxy`. */
  export interface IBoxV1 {
    /** Axis-aligned box used by deterministic collision and mass queries. */
    recipe: "box-v1";

    /** Positive full extents in production meters. */
    parameters: IAutoMovieGeneratedCollisionProxy.IBoxV1Parameters;
  }
}
