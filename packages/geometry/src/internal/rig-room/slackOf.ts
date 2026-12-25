import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IRigFollow } from "./IRigFollow";
import type { RigTie } from "./RigTie";
import { followLaw } from "./followLaw";
import { sumOf } from "./sumOf";

/**
 * The slack of a tie with its slopes: the sum of a `sum`, and the follower less the value that it
 * is given of any other.
 */
export function slackOf(
  rig: IAutoMovieResolvedRig,
  tie: RigTie,
  values: ArrayLike<number>,
): IRigFollow {
  if (tie.type === "sum") return sumOf(tie, values);
  const { value, slopes }: IRigFollow = followLaw(rig, tie, values);
  return {
    value: values[tie.follower]! - value,
    slopes: [
      { leader: tie.follower, falling: 1, growing: 1 },
      ...slopes.map(({ leader, falling, growing }) => ({
        leader,
        falling: -falling,
        growing: -growing,
      })),
    ],
  };
}
