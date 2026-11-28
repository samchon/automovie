import type { IAutoMovieGeneratedCollisionProxy } from "./IAutoMovieGeneratedCollisionProxy";

/**
 * Explicit collision proxy selected from manifest bytes or a deterministic
 * recipe. Appearance geometry never supplies an inferred proxy when this
 * declaration is missing.
 */
export type IAutoMovieCollisionProxyReference =
  | IAutoMovieCollisionProxyReference.IAsset
  | IAutoMovieCollisionProxyReference.IGeneratedCapsuleV1
  | IAutoMovieCollisionProxyReference.IGeneratedBoxV1;

/** Named shapes of `IAutoMovieCollisionProxyReference`. */
export namespace IAutoMovieCollisionProxyReference {
  /** The `kind: "asset"` variant of `IAutoMovieCollisionProxyReference`. */
  export interface IAsset {
    /** Manifest-owned proxy bytes. */
    kind: "asset";

    /** Exact path of a typed JSON proxy asset in this manifest. */
    asset: string;
  }

  /**
   * The `kind: "generated"`, `recipe: "capsule-v1"` variant of
   * `IAutoMovieCollisionProxyReference`.
   */
  export interface IGeneratedCapsuleV1
    extends IAutoMovieGeneratedCollisionProxy.ICapsuleV1 {
    /** Compiler-owned deterministic proxy recipe. */
    kind: "generated";
  }

  /**
   * The `kind: "generated"`, `recipe: "box-v1"` variant of
   * `IAutoMovieCollisionProxyReference`.
   */
  export interface IGeneratedBoxV1
    extends IAutoMovieGeneratedCollisionProxy.IBoxV1 {
    /** Compiler-owned deterministic proxy recipe. */
    kind: "generated";
  }
}
