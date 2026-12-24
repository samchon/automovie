import type { IAutoMovieResolvedFrameDerived } from "./IAutoMovieResolvedFrameDerived";
import type { IAutoMovieResolvedFrameFixed } from "./IAutoMovieResolvedFrameFixed";
import type { IAutoMovieResolvedFrameLoose } from "./IAutoMovieResolvedFrameLoose";

/** A frame reference with numbers in place of names. */
export type IAutoMovieResolvedFrame =
  | IAutoMovieResolvedFrameFixed
  | IAutoMovieResolvedFrameLoose
  | IAutoMovieResolvedFrameDerived;
