import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

/** Body keys for winding up, releasing the implement and recovering to standing. */
export interface IFieldThrowKeys {
  /**
   * The posture the body turns in, the implement wound back.
   */
  wind: IAutoMovieMotionHumanExerciseKey.IKey;

  /**
   * The posture at the release, the throwing arm reaching out and up.
   */
  release: IAutoMovieMotionHumanExerciseKey.IKey;

  /**
   * Relaxed standing.
   */
  stand: IAutoMovieMotionHumanExerciseKey.IKey;
}
