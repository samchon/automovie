import type {
  IAutoMovieMotion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareReadMotion } from "../../clip/prepareReadMotion";
import { prepareRootBetween } from "./prepareRootBetween";
import { rootAtKey } from "./rootAtKey";

/**
 * Prepare the root of an admitted motion by clip-local seconds, borrowing
 * transforms at exact keys and clamped endpoints.
 */
export function prepareSampleRoot(
  motion: IAutoMovieMotion,
): (t: number) => IAutoMovieTransform | null {
  return prepareReadMotion(motion, rootAtKey, prepareRootBetween);
}
