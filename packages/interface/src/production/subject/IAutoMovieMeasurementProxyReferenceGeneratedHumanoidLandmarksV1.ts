import type { IAutoMovieGeneratedMeasurementProxyHumanoidLandmarksV1 } from "./IAutoMovieGeneratedMeasurementProxyHumanoidLandmarksV1";

/**
 * The `kind: "generated"`, `recipe: "humanoid-landmarks-v1"` variant of
 * `IAutoMovieMeasurementProxyReference`.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export interface IAutoMovieMeasurementProxyReferenceGeneratedHumanoidLandmarksV1 extends IAutoMovieGeneratedMeasurementProxyHumanoidLandmarksV1 {
  /** Compiler-owned deterministic proxy recipe. */
  kind: "generated";
}
