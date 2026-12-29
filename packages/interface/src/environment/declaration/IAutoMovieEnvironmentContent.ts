import type { IAutoMovieEnvironmentBuilding } from "./IAutoMovieEnvironmentBuilding";
import type { IAutoMovieEnvironmentCarrier } from "./IAutoMovieEnvironmentCarrier";
import type { IAutoMovieEnvironmentEmitter } from "./IAutoMovieEnvironmentEmitter";
import type { IAutoMovieEnvironmentEnclosed } from "./IAutoMovieEnvironmentEnclosed";
import type { IAutoMovieEnvironmentFurnishing } from "./IAutoMovieEnvironmentFurnishing";
import type { IAutoMovieEnvironmentMass } from "./IAutoMovieEnvironmentMass";
import type { IAutoMovieEnvironmentObject } from "./IAutoMovieEnvironmentObject";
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
  | IAutoMovieEnvironmentCarrier
  | IAutoMovieEnvironmentEnclosed;
