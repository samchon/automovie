import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/** A semantic mask whose format, structure or digest could not be verified. */
export type IAutoMovieSemanticMaskError = IAutoMovieErrorBase<
  "semantic-mask",
  "unsupported" | "invalid" | "digest-mismatch"
>;
