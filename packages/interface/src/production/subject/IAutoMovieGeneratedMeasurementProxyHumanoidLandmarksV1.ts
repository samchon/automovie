import type { IAutoMovieGeneratedMeasurementProxy } from "../scene/IAutoMovieGeneratedMeasurementProxy";

/**
 * The `recipe: "humanoid-landmarks-v1"` variant of
 * `IAutoMovieGeneratedMeasurementProxy`.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export interface IAutoMovieGeneratedMeasurementProxyHumanoidLandmarksV1 {
  /**
   * Height/width envelope whose half diagonal supplies the population
   * projection radius.
   */
  recipe: "humanoid-landmarks-v1";

  /** Positive stature, shoulder width and hip width in production meters. */
  parameters: IAutoMovieGeneratedMeasurementProxy.IHumanoidLandmarksV1Parameters;
}
