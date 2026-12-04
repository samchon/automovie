import { IAutoMovieKeyframe, IAutoMovieMotion, IAutoMovieTransform } from "@automovie/interface";
import { prepareLerpTransform } from "./prepareLerpTransform";
import { prepareReadMotion } from "./prepareReadMotion";

function rootAtKey(key: IAutoMovieKeyframe): IAutoMovieTransform | null {
  return key.pose.root;
}

function prepareRootBetween(
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
): (u: number) => IAutoMovieTransform | null {
  return prepareLerpTransform(lo.pose.root, hi.pose.root);
}

/**
 * Prepare the root of an admitted motion by clip-local seconds, borrowing
 * endpoint transforms.
 */
export function prepareSampleRoot(
  motion: IAutoMovieMotion,
): (t: number) => IAutoMovieTransform | null {
  return prepareReadMotion(motion, rootAtKey, prepareRootBetween);
}
