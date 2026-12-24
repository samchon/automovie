import type { IAutoMovieShotPredicateCoordinate } from "./IAutoMovieShotPredicateCoordinate";
import type { IAutoMovieShotPredicateDistance } from "./IAutoMovieShotPredicateDistance";
import type { IAutoMovieShotPredicatePosition } from "./IAutoMovieShotPredicatePosition";

/**
 * One scalar state or event fact measured from a coordinate of a body or from
 * places in the world.
 */
export type IAutoMovieShotPredicate =
  | IAutoMovieShotPredicateCoordinate
  | IAutoMovieShotPredicatePosition
  | IAutoMovieShotPredicateDistance;
