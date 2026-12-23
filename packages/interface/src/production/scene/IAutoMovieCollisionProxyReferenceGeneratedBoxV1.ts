import type { IAutoMovieGeneratedCollisionProxyBoxV1 } from "./IAutoMovieGeneratedCollisionProxyBoxV1";

/**
 * The `kind: "generated"`, `recipe: "box-v1"` variant of
 * `IAutoMovieCollisionProxyReference`.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export interface IAutoMovieCollisionProxyReferenceGeneratedBoxV1 extends IAutoMovieGeneratedCollisionProxyBoxV1 {
  /** Compiler-owned deterministic proxy recipe. */
  kind: "generated";
}
