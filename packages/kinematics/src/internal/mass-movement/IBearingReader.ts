import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWrenchSpread } from "../motion-measuring/IWrenchSpread";
import type { IMassLoad } from "./IMassLoad";
import type { ReserveOrigin } from "./ReserveOrigin";

/** Tells how far a mass may be moved square to its weight while contacts still give a load. */
export interface IBearingReader {
  /**
   * Prove that every load near one keeps a reserve, for contacts that rest as they are.
   *
   * A set that contacts bear is convex unless one of them takes a share of the whole load, so the corners around all
   * these loads decide. On one level plane the place of the load and its twist are bounded instead.
   *
   * @param about The place about which the moment of each load is told.
   * @param spread How far the force and the moment of a load can be from those of `load`.
   * @param margin The reserve, metres. Below 0 it is what may be missing.
   * @returns `false` where the bound does not tell, which is no proof of the opposite.
   */
  readonly bears: (
    load: IMassLoad,
    about: IAutoMovieVector3,
    spread: IWrenchSpread,
    margin: number,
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
