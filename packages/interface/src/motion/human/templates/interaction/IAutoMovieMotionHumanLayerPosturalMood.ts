import type { IAutoMovieMotionHumanPosturalMood } from "../../performance/IAutoMovieMotionHumanPosturalMood";

/**
 * A carriage worn over part of the film, such as a person who tires. It adds to
 * the carriage of the performer's style.
 */
export interface IAutoMovieMotionHumanLayerPosturalMood {
  /** The variant's tag. */
  readonly type: "posturalMood";

  /** The carriage. */
  readonly mood: IAutoMovieMotionHumanPosturalMood;
}
