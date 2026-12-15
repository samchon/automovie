import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** The `kind: "node"` variant of `IAutoMovieSoftAnchorBinding`. */
export interface IAutoMovieSoftAnchorBindingNode {
  /** Bind to a production scene node. */
  kind: "node";

  /** Stable scene-node identity. */
  node: string;

  /** Node-local anchor offset in meters. */
  offset: IAutoMovieVector3;
}
