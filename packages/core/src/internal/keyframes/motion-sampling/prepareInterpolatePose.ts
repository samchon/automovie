import type { IAutoMovieKeyframe, IAutoMoviePose } from "@automovie/interface";

import type { IPoseJointIndex } from "./IPoseJointIndex";
import { prepareJointIndex } from "./prepareJointIndex";
import { preparePoseInterval } from "./preparePoseInterval";

/** Bind a motion's adjacent pose intervals in ascending key order. */
export function prepareInterpolatePose(
  skeleton: string,
): (
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
  index: number,
) => (u: number) => IAutoMoviePose {
  let previous: IPoseJointIndex | undefined;
  return (
    lo: IAutoMovieKeyframe,
    hi: IAutoMovieKeyframe,
    index: number,
  ): ((u: number) => IAutoMoviePose) => {
    const from: IPoseJointIndex =
      index === 0 ? prepareJointIndex(lo.pose) : previous!;
    const to: IPoseJointIndex = prepareJointIndex(hi.pose);
    previous = to;
    return preparePoseInterval(skeleton, from, to);
  };
}
