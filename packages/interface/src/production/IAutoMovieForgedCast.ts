import type { IAutoMovieForgedCastFailure } from "./IAutoMovieForgedCastFailure";
import type { IAutoMovieForgedCastSuccess } from "./IAutoMovieForgedCastSuccess";

/**
 * What `forgeCast` returns: every stand-in rig validated and keyed by the cast
 * node it embodies, ready for the staged scene's `modelRef ?? node` join, or
 * every contradiction the forge plan carried.
 */
export type IAutoMovieForgedCast =
  | IAutoMovieForgedCastSuccess
  | IAutoMovieForgedCastFailure;
