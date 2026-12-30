import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMassLoad } from "./IMassLoad";
import type { ReserveOrigin } from "./ReserveOrigin";

/** Tells how far a mass may be moved square to its weight while contacts still give a load. */
export interface IBearingReader {
  /** Prove a translating load with no intrinsic moment on a fixed horizontal support. */
  readonly containsTranslation?: (
    centre: IAutoMovieVector3,
    across: number,
    rise: number,
    ratio: number,
  ) => boolean;

  /**
   * Metres, never more than is true. Negative by the distance that is missing, and minus
   * infinity when no place would help.
   *
   * @param about The place about which the moment is told.
   * @param exact When `false`, any nonnegative return value suffices whenever the load is borne;
   *   negative violations are still computed exactly. Defaults to `true`.
   */
  readonly read: (
    load: IMassLoad,
    about: IAutoMovieVector3,
    exact?: boolean,
  ) => IAutoMovieStagingResult<number> & { readonly origin?: ReserveOrigin };
}
