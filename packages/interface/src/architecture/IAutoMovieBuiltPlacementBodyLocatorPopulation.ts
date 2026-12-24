/**
 * Locator for one compact population, measured as the one world box its
 * prototype bounds and placement law derive.
 *
 * @todo Waits for the engine to decide support and overlap of any two placed
 *   bodies from their shapes and loads. Then that query replaces this type.
 */
export interface IAutoMovieBuiltPlacementBodyLocatorPopulation {
  /** Address one compact repeated population without expanding its members. */
  kind: "population";

  /**
   * Stable instance-set identity (`set.id`) inside the queried built
   * environment.
   */
  id: string;
}
