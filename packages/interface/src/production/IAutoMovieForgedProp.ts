import type { IAutoMovieForgedPropFailure } from "./IAutoMovieForgedPropFailure";
import type { IAutoMovieForgedPropSuccess } from "./IAutoMovieForgedPropSuccess";

/**
 * What `forgeProp` returns: the spec gated on its model and articulation
 * contracts, ready for staging to place and, when articulated, for
 * `resolveFrame` to constrain and drive through `bindProfile`; or every
 * violation the spec carried.
 */
export type IAutoMovieForgedProp =
  | IAutoMovieForgedPropSuccess
  | IAutoMovieForgedPropFailure;
