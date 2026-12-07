import type {
  IAutoMovieMotion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareReadMotion } from "./prepareReadMotion";
import { prepareRootBetween } from "./prepareRootBetween";
import { rootAtKey } from "./rootAtKey";

/**
 * Prepare the root of an admitted motion by clip-local seconds, borrowing
 * endpoint transforms.
 */
export function prepareSampleRoot(
  motion: IAutoMovieMotion,
): (t: number) => IAutoMovieTransform | null {
  return prepareReadMotion(motion, rootAtKey, prepareRootBetween);
}
