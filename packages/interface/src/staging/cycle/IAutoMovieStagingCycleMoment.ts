import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";

/** A moment, at which the cycle stops. */
export interface IAutoMovieStagingCycleMoment {
  /** The variant. */
  readonly type: "moment";

  /** The moment. */
  readonly at: IAutoMovieInstantReference;

  /** Whether the running pass is finished first or cut there. */
  readonly pass: "finished" | "cut";
}
