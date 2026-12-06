import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

/**
 * The key of a body's relaxed standing: its arms hanging as the stand law
 * hangs them (`stand.relaxed`). A plan that names it in its spans holds the
 * one record it built, so its spans compare it by identity.
 * Parameter body: The body.
 * Returns: The key.
 */
export function exerciseKeyStanding(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return {
    pitch: 0,
    roll: 0,
    yaw: 0,
    lift: 0,
    joints: body.relaxed,
  };
}
