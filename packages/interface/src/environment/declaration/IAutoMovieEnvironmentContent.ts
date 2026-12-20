import type { IAutoMovieEnvironmentBuilding } from "./IAutoMovieEnvironmentBuilding";
import type { IAutoMovieEnvironmentEmitter } from "./IAutoMovieEnvironmentEmitter";
import type { IAutoMovieEnvironmentFurnishing } from "./IAutoMovieEnvironmentFurnishing";
import type { IAutoMovieEnvironmentLift } from "./IAutoMovieEnvironmentLift";
import type { IAutoMovieEnvironmentMass } from "./IAutoMovieEnvironmentMass";
import type { IAutoMovieEnvironmentObject } from "./IAutoMovieEnvironmentObject";
import type { IAutoMovieEnvironmentRide } from "./IAutoMovieEnvironmentRide";
import type { IAutoMovieEnvironmentTerrain } from "./IAutoMovieEnvironmentTerrain";

/**
 * What stands in one frame.
 *
 * A content states its own data only. It holds no id and no place, so one value
 * can stand in several entries.
 */
export type IAutoMovieEnvironmentContent =
  | IAutoMovieEnvironmentEmitter
  | IAutoMovieEnvironmentObject
  | IAutoMovieEnvironmentMass
  | IAutoMovieEnvironmentBuilding
  | IAutoMovieEnvironmentFurnishing
  | IAutoMovieEnvironmentTerrain
  | IAutoMovieEnvironmentLift
  | IAutoMovieEnvironmentRide;
