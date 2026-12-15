import type { IAutoMovieGeometrySelector } from "./IAutoMovieGeometrySelector";

/** The `query: "reach"` variant of `IAutoMovieGeometryQuery`. */
export interface IAutoMovieGeometryQueryReach {
  /** Reachability query. */
  query: "reach";

  /** Actor id. */
  actor: string;

  /** Optional shot that disambiguates actors appearing more than once. */
  shot?: string;

  /** Target selector. */
  target: IAutoMovieGeometrySelector;

  /** Optional shot time in seconds. */
  time?: number;
}
