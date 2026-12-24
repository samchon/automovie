import type { IAutoMovieLandmarkSet } from "../inspection/IAutoMovieLandmarkSet";

/**
 * The points and shapes of a landmark set of the film's own bodies, drawn over
 * black, meshes hidden.
 */
export interface IAutoMovieControlRecordPoseLandmarks {
  /** The pass. */
  pass: "pose";

  /** A landmark set the subject supplies. */
  kind: "landmarks";

  /** The set, which says what every shape and colour of the picture stands for. */
  set: IAutoMovieLandmarkSet;
}
