import type { IAutoMovieStagingMeasureAngle } from "./IAutoMovieStagingMeasureAngle";
import type { IAutoMovieStagingMeasureClearance } from "./IAutoMovieStagingMeasureClearance";
import type { IAutoMovieStagingMeasureComfort } from "./IAutoMovieStagingMeasureComfort";
import type { IAutoMovieStagingMeasureCoordinate } from "./IAutoMovieStagingMeasureCoordinate";
import type { IAutoMovieStagingMeasureCover } from "./IAutoMovieStagingMeasureCover";
import type { IAutoMovieStagingMeasureDistance } from "./IAutoMovieStagingMeasureDistance";
import type { IAutoMovieStagingMeasureEffort } from "./IAutoMovieStagingMeasureEffort";
import type { IAutoMovieStagingMeasureInside } from "./IAutoMovieStagingMeasureInside";
import type { IAutoMovieStagingMeasureLoad } from "./IAutoMovieStagingMeasureLoad";
import type { IAutoMovieStagingMeasurePower } from "./IAutoMovieStagingMeasurePower";
import type { IAutoMovieStagingMeasureRate } from "./IAutoMovieStagingMeasureRate";
import type { IAutoMovieStagingMeasureSlip } from "./IAutoMovieStagingMeasureSlip";
import type { IAutoMovieStagingMeasureSupport } from "./IAutoMovieStagingMeasureSupport";
import type { IAutoMovieStagingMeasureTravel } from "./IAutoMovieStagingMeasureTravel";
import type { IAutoMovieStagingMeasureVolume } from "./IAutoMovieStagingMeasureVolume";

/**
 * A number that can be read from the bodies at any moment.
 *
 * Goals want it, conditions judge it and events wait for it, so one definition
 * serves all three.
 */
export type IAutoMovieStagingMeasure =
  | IAutoMovieStagingMeasureDistance
  | IAutoMovieStagingMeasureAngle
  | IAutoMovieStagingMeasureCoordinate
  | IAutoMovieStagingMeasureClearance
  | IAutoMovieStagingMeasureComfort
  | IAutoMovieStagingMeasureInside
  | IAutoMovieStagingMeasureCover
  | IAutoMovieStagingMeasureSupport
  | IAutoMovieStagingMeasureSlip
  | IAutoMovieStagingMeasureTravel
  | IAutoMovieStagingMeasureLoad
  | IAutoMovieStagingMeasureEffort
  | IAutoMovieStagingMeasurePower
  | IAutoMovieStagingMeasureVolume
  | IAutoMovieStagingMeasureRate;
