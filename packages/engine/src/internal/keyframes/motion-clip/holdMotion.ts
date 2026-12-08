import {
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareKey } from "./prepareKey";

/**
 * Hold the supplied pose for a finite positive duration in seconds,
 * retargeting only its skeleton identity; two linear keyframes carry shallow
 * pose copies with shared nested root/joint records and no expression.
 */
export function holdMotion(
  id: string,
  skeleton: string,
  pose: IAutoMoviePose,
  duration: number,
): IAutoMovieMotion {
  if (duration <= 0) throw new Error("hold duration must be positive");

  const key: (time: number, pose: IAutoMoviePose) => IAutoMovieKeyframe =
    prepareKey("linear");
  return {
    id,
    skeleton,
    duration,
    loop: "none",
    keyframes: [
      key(0, { ...pose, skeleton }),
      key(duration, { ...pose, skeleton }),
    ],
  };
}
