import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";

/** Prepare the arms and leg spread of the cartwheel's four-spoke shape. */
export function prepareCartwheelWheelPose(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return prepareExerciseKeyFrom(body)(
    {},
    { spread: 35, raise: 150, elbow: 3 },
  );
}
