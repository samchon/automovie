import type { IAutoMovieGeneratedMeasurementProxy } from "./IAutoMovieGeneratedMeasurementProxy";

/** The `recipe: "box-v1"` variant of `IAutoMovieGeneratedMeasurementProxy`. */
export interface IAutoMovieGeneratedMeasurementProxyBoxV1 {
  /**
   * Box envelope whose half diagonal supplies the population projection
   * radius.
   */
  recipe: "box-v1";

  /** Positive full extents in production meters. */
  parameters: IAutoMovieGeneratedMeasurementProxy.IBoxV1Parameters;
}
