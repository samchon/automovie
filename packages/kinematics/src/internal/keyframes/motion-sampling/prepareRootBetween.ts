import type {
  IAutoMovieKeyframe,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareLerpTransform } from "./prepareLerpTransform";

/** Prepare the root between two keys by the segment's eased share. */
export function prepareRootBetween(
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
): (u: number) => IAutoMovieTransform | null {
  return prepareLerpTransform(lo.pose.root, hi.pose.root);
}
