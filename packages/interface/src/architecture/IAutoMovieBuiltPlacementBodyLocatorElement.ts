/** Locator for one individual building element, addressed by its id. */
export interface IAutoMovieBuiltPlacementBodyLocatorElement {
  /** Address an individual visible building element. */
  kind: "element";

  /** Stable element identity inside the queried built environment. */
  id: string;
}
