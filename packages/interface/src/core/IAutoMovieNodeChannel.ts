/**
 * A channel addressing a node's transform component or morph weights, following
 * glTF core.
 *
 * Translation and scale hold three values, rotation holds x/y/z/w and weights
 * uses the unchecked model morph-target width. Interior linear rotation samples
 * use slerp under a unit-input premise; cubic samples normalize, while endpoint
 * samples copy authored values without normalization. Its key is
 * node:<node>:<path>.
 */
export interface IAutoMovieNodeChannel {
  /** Selects the node arm of `IAutoMovieChannel`. */
  kind: "node";

  /**
   * Id of the targeted node.
   */
  node: string;

  /**
   * Which animatable property of the node: one TRS component, or weights for
   * variable-width morph target weights.
   */
  path: "translation" | "rotation" | "scale" | "weights";
}
