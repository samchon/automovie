import type { IAutoMovieShotPredicateDistance } from "./IAutoMovieShotPredicateDistance";
import type { IAutoMovieShotPredicateJointAngle } from "./IAutoMovieShotPredicateJointAngle";
import type { IAutoMovieShotPredicatePosition } from "./IAutoMovieShotPredicatePosition";

/**
 * One scalar state or event fact measured from compiled pose or world
 * placement.
 */
export type IAutoMovieShotPredicate =
  | IAutoMovieShotPredicateJointAngle
  | IAutoMovieShotPredicatePosition
  | IAutoMovieShotPredicateDistance;
