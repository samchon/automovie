import type { IAutoMovieVector2 } from "@automovie/interface";

import type { ICutSource } from "./ICutSource";

/** All that the drafting of a piece reads beside its declaration. */
export interface ICutSources {
  /** The figures and unknowns of the garment. */
  readonly values: ICutSource<number>;

  /** The places of the piece that are found so far. */
  readonly landmarks: ICutSource<IAutoMovieVector2>;

  /** Which way the curve goes on at each landmark that was found on one, of any length. */
  readonly headings: ICutSource<IAutoMovieVector2>;
}
