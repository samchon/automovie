import type { IAutoMovieCollisionProxyReferenceAsset } from "../subject/IAutoMovieCollisionProxyReferenceAsset";
import type { IAutoMovieCollisionProxyReferenceGeneratedBoxV1 } from "./IAutoMovieCollisionProxyReferenceGeneratedBoxV1";
import type { IAutoMovieCollisionProxyReferenceGeneratedCapsuleV1 } from "./IAutoMovieCollisionProxyReferenceGeneratedCapsuleV1";

/**
 * Explicit collision proxy selected from manifest bytes or a deterministic
 * recipe. Appearance geometry never supplies an inferred proxy when this
 * declaration is missing.
 */
export type IAutoMovieCollisionProxyReference =
  | IAutoMovieCollisionProxyReferenceAsset
  | IAutoMovieCollisionProxyReferenceGeneratedCapsuleV1
  | IAutoMovieCollisionProxyReferenceGeneratedBoxV1;
