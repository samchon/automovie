import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { SIDES as SEATED_HANDS_SIDES } from "../../reference-frames/SIDES";
import type { PalmRests as SeatedHandsThighsPalmRests } from "../../seated-placement/seated-hands-thighs/PalmRests";
import type { Slides as SeatedHandsThighsSlides } from "../../seated-placement/seated-hands-thighs/Slides";
import { prepareThighs as seatedHandsThighsPrepareThighs } from "../../seated-placement/seated-hands-thighs/prepareThighs";
import { prepareResolved } from "./prepareResolved";
import { thighBones as seatedHandsThighBones } from "./thighBones";

/**
 * Lay both palms on their own front thighs, fingers toward the knees, each
 * at the slide its action keeps (`seatedHandsThighs.prepareEntered`), the
 * thigh's front region when none. The input's leg goals are solved before the
 * surface is measured.
 * Parameter body: The body.
 * Parameter side: One hand when supplied; both when absent.
 * Parameter skin: The palms and thigh skin prepared once for the law.
 * Returns: From the posture with its leg goals and each palm's slide along
 * its thigh where the action keeps one, the arm goals.
 */
export function prepareHands(
  body: IAutoMovieMotionHumanBody,
  side?: AutoMovieHumanSide,
  skin?: SeatedHandsThighsPalmRests,
): (
  posture: IAutoMovieMotionHumanPosture,
  kept?: SeatedHandsThighsSlides,
) => IAutoMovieMotionHumanPosture["limbs"] {
  const sides: readonly AutoMovieHumanSide[] =
    side === undefined ? SEATED_HANDS_SIDES : [side];
  const resolve: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieResolvedBones = prepareResolved(
    body,
    seatedHandsThighBones(body, sides, false),
  );
  const thighs: ReturnType<typeof seatedHandsThighsPrepareThighs> =
    seatedHandsThighsPrepareThighs(body, sides, skin);
  return (
    posture: IAutoMovieMotionHumanPosture,
    kept?: SeatedHandsThighsSlides,
  ): IAutoMovieMotionHumanPosture["limbs"] =>
    thighs(posture, resolve(posture), kept);
}
