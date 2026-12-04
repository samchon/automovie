import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";
import { exerciseKeyStood } from "../exercise-keys/exerciseKeyStood";

/** Prepare the closing feet-together shape of a round-off. */
export function prepareRoundOffLanding(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return prepareExerciseKeyFrom(body)(
    {},
    { ...exerciseKeyStood(0, 30, 15), shoulder: 150, elbow: 5 },
  );
}
