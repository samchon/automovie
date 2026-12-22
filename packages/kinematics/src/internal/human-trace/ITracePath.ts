import type { IAutoMovieVector3 } from "@automovie/interface";

/** A path on the film clock, in its own frame. */
export interface ITracePath {
  /** The film seconds between which the path is followed. */
  readonly start: number;
  readonly end: number;
  /** The film seconds between which the effector is on the surface. */
  readonly touch?: readonly [start: number, end: number];
  /** The film seconds between the ends at which the path has a corner. */
  readonly corners: readonly number[];
  /** Points that show how far the path runs, each with a film second. */
  readonly marks: readonly { readonly time: number; readonly point: IAutoMovieVector3 }[];
  /** Where the path is, resting at its ends outside them. */
  at(second: number): IAutoMovieVector3;
}
