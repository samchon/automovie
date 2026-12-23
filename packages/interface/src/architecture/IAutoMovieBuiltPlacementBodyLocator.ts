import type { IAutoMovieBuiltPlacementBodyLocatorElement } from "./IAutoMovieBuiltPlacementBodyLocatorElement";
import type { IAutoMovieBuiltPlacementBodyLocatorPopulation } from "./IAutoMovieBuiltPlacementBodyLocatorPopulation";

/**
 * An addressable placed body whose current world bounds a building query can
 * derive without expanding authored repetition.
 *
 * An unknown id or transform-only element resolves to no extent and the
 * pair/sweep queries report it unresolved. This does not suppress other
 * failures: an existing population's `along-route` layout or invalid placement
 * subset throws through its bounds fold, and malformed hierarchies or unusable
 * numerical staging can throw. Queries require admitted records rather than
 * performing full building validation themselves.
 *
 * @todo Waits for the engine to decide support and overlap of any two placed
 *   bodies from their shapes and loads. Then that query replaces this type.
 */
export type IAutoMovieBuiltPlacementBodyLocator =
  | IAutoMovieBuiltPlacementBodyLocatorElement
  | IAutoMovieBuiltPlacementBodyLocatorPopulation;
