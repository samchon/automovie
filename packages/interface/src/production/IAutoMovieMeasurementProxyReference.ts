import type { IAutoMovieMeasurementProxyReferenceAsset } from "./IAutoMovieMeasurementProxyReferenceAsset";
import type { IAutoMovieMeasurementProxyReferenceGeneratedBoxV1 } from "./IAutoMovieMeasurementProxyReferenceGeneratedBoxV1";
import type { IAutoMovieMeasurementProxyReferenceGeneratedHumanoidLandmarksV1 } from "./IAutoMovieMeasurementProxyReferenceGeneratedHumanoidLandmarksV1";

/**
 * An explicitly selected projection envelope from registered JSON bytes or a
 * closed generated recipe.
 */
export type IAutoMovieMeasurementProxyReference =
  | IAutoMovieMeasurementProxyReferenceAsset
  | IAutoMovieMeasurementProxyReferenceGeneratedBoxV1
  | IAutoMovieMeasurementProxyReferenceGeneratedHumanoidLandmarksV1;
