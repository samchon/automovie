import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";

/**
 * The arched line, the legs together and arms overhead, used on support and
 * in flight (provisional angles).
 * Parameter key: The body's prepared exercise key reader.
 * Returns: The key.
 */
export function arched(
  key: ReturnType<typeof prepareExerciseKeyFrom>,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return key(
    { spine: [-10, 0, 0], chest: [-10, 0, 0] },
    { hip: -10, knee: 0, ankle: 0, shoulder: 175, raise: 10, elbow: 0 },
  );
}
