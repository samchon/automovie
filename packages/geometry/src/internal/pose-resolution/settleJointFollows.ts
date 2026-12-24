import type {
  IAutoMovieJointFollow,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { listJointFollows } from "./listJointFollows";
import { prepareResolvePose } from "./prepareResolvePose";
import { segmentRaise } from "./segmentRaise";

/**
 * The follows of a skeleton that was bound with its segments already raised.
 *
 * Its rest holds the joint where that raise had brought it. So no turn begins
 * below the raise at rest, and the rest pose stays what was bound.
 */
export function settleJointFollows(
  skeleton: IAutoMovieSkeleton,
): IAutoMovieJointFollow[] {
  const rest = prepareResolvePose(skeleton)({
    skeleton: skeleton.id,
    root: null,
    joints: [],
  });
  return listJointFollows(skeleton).map(
    (follow: IAutoMovieJointFollow): IAutoMovieJointFollow => ({
      ...follow,
      after: Math.max(follow.after, segmentRaise(follow, rest)),
    }),
  );
}
