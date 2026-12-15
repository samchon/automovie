/** The `query: "pose"` variant of `IAutoMovieGeometryQuery`. */
export interface IAutoMovieGeometryQueryPose {
  /** Resolved pose query. */
  query: "pose";

  /** Actor id. */
  actor: string;

  /** Optional shot id. */
  shot?: string;

  /** Time in seconds. */
  time: number;
}
