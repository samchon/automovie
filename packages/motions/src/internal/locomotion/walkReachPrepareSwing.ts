import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { WALK_REACH_EXTENSION } from "./WALK_REACH_EXTENSION";
import { WALK_REACH_FADE } from "./WALK_REACH_FADE";
import { WALK_REACH_SHORT_KNEE } from "./WALK_REACH_SHORT_KNEE";
import { WALK_REACH_STANCE_SIDE } from "./WALK_REACH_STANCE_SIDE";
import { WALK_REACH_TWIST } from "./WALK_REACH_TWIST";
import { prepareWalkReachSwing } from "./prepareWalkReachSwing";

/**
 * Prepare fixed body and foot geometry that hold a swinging foot inside its
 * leg's ranges under a settled pelvis: the ankle within reach and no further
 * behind the hip than a thigh `EXTENSION` degrees back and the knee's bend
 * carry it (an ankle past that turns forward onto that boundary at the same
 * hip-to-ankle distance and knee angle), the heading within `TWIST` of the
 * pelvis, the pitch inside the ankle's range, and neither toe nor heel nearer
 * the floor than the swing carried them.
 * Parameter body: The action's unchanged body.
 * Parameter side: The swinging foot.
 * Returns: This law's same swing constraints with its fixed bounds prepared.
 * Its `ratio` is the ratio of the swing, when the caller's stances may stand
 * outside these ranges (a foot rolled onto its edge, a stance far behind
 * the hip): the ranges then come in over the first `FADE` of the swing and
 * go over its last, so the swing leaves and joins its stances where they
 * stand. Held throughout when absent.
 */
export function walkReachPrepareSwing(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): ReturnType<typeof prepareWalkReachSwing> {
  return prepareWalkReachSwing(body, side, {
    knee: WALK_REACH_SHORT_KNEE,
    extension: WALK_REACH_EXTENSION,
    side: WALK_REACH_STANCE_SIDE,
    twist: WALK_REACH_TWIST,
    fade: WALK_REACH_FADE,
  });
}
