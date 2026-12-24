/**
 * Locator for one individual building element, addressed by its id.
 *
 * @todo Waits for the engine to decide support and overlap of any two placed
 *   bodies from their shapes and loads. Then that query replaces this type.
 */
export interface IAutoMovieBuiltPlacementBodyLocatorElement {
  /** Address an individual visible building element. */
  kind: "element";

  /** Stable element identity inside the queried built environment. */
  id: string;
}
