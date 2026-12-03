import type { IAutoMovieMotionHumanEnsemble } from "./IAutoMovieMotionHumanEnsemble";

/** Starting places listed by member index. */
export interface IAutoMovieMotionHumanEnsembleListPlaces {
  /** Discriminator: a list. */
  type: "list";

  /** Each member's starting place, by index. */
  values: readonly IAutoMovieMotionHumanEnsemble.IPlace[];

  /** Absent from a list. */
  read?: never;
}
