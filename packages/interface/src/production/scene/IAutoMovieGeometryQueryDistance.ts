import type { IAutoMovieGeometrySelector } from "./IAutoMovieGeometrySelector";

/** The `query: "distance"` variant of `IAutoMovieGeometryQuery`. */
export interface IAutoMovieGeometryQueryDistance {
  /** Distance query. */
  query: "distance";

  /** First selector. */
  from: IAutoMovieGeometrySelector;

  /** Second selector. */
  to: IAutoMovieGeometrySelector;

  /** Optional shot that disambiguates recurring actors. */
  shot?: string;

  /** Optional shot-local sample time, zero by default. */
  time?: number;
}
