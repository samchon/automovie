/** The `query: "camera"` variant of `IAutoMovieGeometryQuery`. */
export interface IAutoMovieGeometryQueryCamera {
  /**
   * Camera root-point projection query; pixel occlusion remains a
   * frame-review concern.
   */
  query: "camera";

  /** Shot id. */
  shot: string;

  /** Time in seconds. */
  time: number;

  /** Unique compiled scene-node ids whose animated roots are projected. */
  subjects: string[];
}
