import type { IAutoMovieGeneratedMeasurementProxy } from "./IAutoMovieGeneratedMeasurementProxy";

/**
 * An explicitly selected projection envelope from registered JSON bytes or a
 * closed generated recipe.
 */
export type IAutoMovieMeasurementProxyReference =
  | IAutoMovieMeasurementProxyReference.IAsset
  | IAutoMovieMeasurementProxyReference.IGeneratedBoxV1
  | IAutoMovieMeasurementProxyReference.IGeneratedHumanoidLandmarksV1;

/** Named shapes of `IAutoMovieMeasurementProxyReference`. */
export namespace IAutoMovieMeasurementProxyReference {
  /** The `kind: "asset"` variant of `IAutoMovieMeasurementProxyReference`. */
  export interface IAsset {
    /** Manifest-owned proxy bytes. */
    kind: "asset";

    /** Exact path of a typed JSON proxy asset in this manifest. */
    asset: string;
  }

  /**
   * The `kind: "generated"`, `recipe: "box-v1"` variant of
   * `IAutoMovieMeasurementProxyReference`.
   */
  export interface IGeneratedBoxV1
    extends IAutoMovieGeneratedMeasurementProxy.IBoxV1 {
    /** Compiler-owned deterministic proxy recipe. */
    kind: "generated";
  }

  /**
   * The `kind: "generated"`, `recipe: "humanoid-landmarks-v1"` variant of
   * `IAutoMovieMeasurementProxyReference`.
   */
  export interface IGeneratedHumanoidLandmarksV1
    extends IAutoMovieGeneratedMeasurementProxy.IHumanoidLandmarksV1 {
    /** Compiler-owned deterministic proxy recipe. */
    kind: "generated";
  }
}
