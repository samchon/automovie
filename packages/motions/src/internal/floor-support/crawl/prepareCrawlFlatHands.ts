import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { FLAT } from "./FLAT";

/**
 * Prepare the crawl's flat fingers without constructing palm goals. This
 * serves descent phases whose joint-space arm writer replaces both goals
 * immediately, while retaining the laid posture's finger fallback.
 * Returns: A reader of a new posture and joint map from the current kneeling
 * posture with its leg goals, with all other fields preserved.
 */
export function prepareCrawlFlatHands(): (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => ({
    ...posture,
    joints: { ...posture.joints, ...FLAT.left, ...FLAT.right },
  });
}
