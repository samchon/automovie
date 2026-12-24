/**
 * A target that is a staged scene node, a camera included. Prefer it over a
 * literal {@link IAutoMoviePointTarget} whenever the target is a thing in the
 * scene, because the engine reads the node's own placement instead of a copied
 * coordinate.
 */
export interface IAutoMovieNodeTarget {
  /** Selects a staged scene node as the target representation. */
  kind: "node";

  /** Staged scene node or camera id pointed at. */
  node: string;
}
