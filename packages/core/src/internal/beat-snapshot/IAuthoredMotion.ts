import type {
  IAutoMovieMotion,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A motion and its position in the authored motion list. */
export interface IAuthoredMotion {
  motion: IAutoMovieMotion;
  index: number;

  /** Read a clip-local pose, sharing preparation across beat samples. */
  sample: (instant: number) => IAutoMoviePose;

  /** Read local translation on the closed clip interval, including a repeat's last key. */
  translation: (instant: number) => IAutoMovieVector3 | null;
}
