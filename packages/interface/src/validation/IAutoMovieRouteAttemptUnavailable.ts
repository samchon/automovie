import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/** A route request with no sampled progress. */
export interface IAutoMovieRouteAttemptUnavailable {
  /** Preview has no traversable route. */
  readonly type: "unavailable";

  /** The placed origin, or null when placement failed. */
  readonly origin: IAutoMovieVector3 | null;
}
