import type {
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieMotionSample,
  IAutoMoviePose,
} from "@automovie/interface";

import { preparePoseAtKey } from "./preparePoseAtKey";

/** Prepare a key's sample: its pose on the motion's skeleton and its expression. */
export function prepareMotionSample(
  motion: IAutoMovieMotion,
): (key: IAutoMovieKeyframe) => IAutoMovieMotionSample {
  const pose: (key: IAutoMovieKeyframe) => IAutoMoviePose =
    preparePoseAtKey(motion);
  return (key: IAutoMovieKeyframe): IAutoMovieMotionSample => ({
    pose: pose(key),
    expression: key.expression,
  });
}
