import type { IAutoMovieEnvironmentBuilding } from "./IAutoMovieEnvironmentBuilding";
import type { IAutoMovieEnvironmentCarrier } from "./IAutoMovieEnvironmentCarrier";
import type { IAutoMovieEnvironmentEmitter } from "./IAutoMovieEnvironmentEmitter";
import type { IAutoMovieEnvironmentEnclosed } from "./IAutoMovieEnvironmentEnclosed";
import type { IAutoMovieEnvironmentFurnishing } from "./IAutoMovieEnvironmentFurnishing";
import type { IAutoMovieEnvironmentMass } from "./IAutoMovieEnvironmentMass";
import type { IAutoMovieEnvironmentObject } from "./IAutoMovieEnvironmentObject";
import type { IAutoMovieEnvironmentTerrain } from "./IAutoMovieEnvironmentTerrain";

/**
 * The closed union of built-in environment content kinds handled directly by
 * `@automovie/geometry` without caller-supplied `environmentKinds` (#8827).
 */
export type IAutoMovieEnvironmentBuiltInContent =
  | IAutoMovieEnvironmentEmitter
  | IAutoMovieEnvironmentObject
  | IAutoMovieEnvironmentMass
  | IAutoMovieEnvironmentBuilding
  | IAutoMovieEnvironmentFurnishing
  | IAutoMovieEnvironmentTerrain
  | IAutoMovieEnvironmentCarrier
  | IAutoMovieEnvironmentEnclosed;
