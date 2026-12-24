/**
 * One placement of the scene that belongs to a layer of spaces.
 *
 * Its model, its frame and the pose of its joints are those of the placement
 * `${layer.id}/${id}`.
 */
export interface IAutoMovieBuiltElement {
  /** Identity within the layer. */
  id: string;

  /** Open label, not blank, such as `wall`, `tread`, `door` or `roof`. */
  kind: string;

  /**
   * The space it belongs to. It is `null` for one that belongs to a boundary between
   * spaces, which lists it.
   */
  space: string | null;
}
