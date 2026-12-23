import type { IAutoMovieGeneratedCollisionProxy } from "./IAutoMovieGeneratedCollisionProxy";

/**
 * The `recipe: "box-v1"` variant of `IAutoMovieGeneratedCollisionProxy`.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export interface IAutoMovieGeneratedCollisionProxyBoxV1 {
  /** Axis-aligned box used by deterministic collision and mass queries. */
  recipe: "box-v1";

  /** Positive full extents in production meters. */
  parameters: IAutoMovieGeneratedCollisionProxy.IBoxV1Parameters;
}
