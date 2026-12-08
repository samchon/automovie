import { IAutoMovieMotion, IAutoMoviePose } from "@automovie/interface";

import { prepareKey } from "./prepareKey";

/**
 * Build a non-looping rest-to-strike-to-rest clip with a 40% peak over a
 * positive second duration. The supplied clinical strike pose is borrowed and
 * the empty rest pose is shared only within this clip.
 */
export function createActorJabClip(
  id: string,
  skeleton: string,
  pose: IAutoMoviePose,
  duration: number,
): IAutoMovieMotion {
  const rest: IAutoMoviePose = { skeleton, root: null, joints: [] };
  return {
    id,
    skeleton,
    duration,
    loop: "none",
    keyframes: [
      prepareKey("easeIn")(0, rest),
      prepareKey("easeOut")(duration * 0.4, pose),
      prepareKey("easeInOut")(duration, rest),
    ],
  };
}
