import type { IAutoMovieGeneratedCollisionProxyCapsuleV1 } from "./IAutoMovieGeneratedCollisionProxyCapsuleV1";

/**
 * The `kind: "generated"`, `recipe: "capsule-v1"` variant of
 * `IAutoMovieCollisionProxyReference`.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export interface IAutoMovieCollisionProxyReferenceGeneratedCapsuleV1 extends IAutoMovieGeneratedCollisionProxyCapsuleV1 {
  /** Compiler-owned deterministic proxy recipe. */
  kind: "generated";
}
