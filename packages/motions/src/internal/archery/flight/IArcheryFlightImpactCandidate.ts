import type { IAutoMovieVector3 } from "@automovie/interface";

/** Intermediate earliest-impact witness on the elapsed flight clock. */
export interface IArcheryFlightImpactCandidate {
  /** Identifier of the struck target or `"ground"`. */
  readonly id: string;

  /** Elapsed seconds since release. */
  readonly elapsed: number;

  /** World impact point of the arrow's striking tip. */
  readonly point: IAutoMovieVector3;

  /** Outward unit normal of the struck surface. */
  readonly normal: IAutoMovieVector3;
}
