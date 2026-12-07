import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { SIDES as SEATED_HANDS_SIDES } from "../../reference-frames/SIDES";
import type { PalmRests as SeatedHandsThighsPalmRests } from "../../seated-placement/seated-hands-thighs/PalmRests";
import type { Slides as SeatedHandsThighsSlides } from "../../seated-placement/seated-hands-thighs/Slides";
import { prepareTowardThighs } from "./prepareTowardThighs";

/**
 * Move the hands from their posed hanging origins to their thighs by a
 * caller-eased ratio, clamped by the endpoint branches at zero and one.
 * Each palm keeps the given slide along its thigh where one is given
 * (`seatedHandsThighs.prepareEntered`).
 * Parameter body: The body.
 * Parameter skin: The palms and thigh skin prepared once for the law.
 * Returns: From the posture, the ratio and the slides, the posture with arm
 * goals.
 */
export function prepareArms(
  body: IAutoMovieMotionHumanBody,
  skin?: SeatedHandsThighsPalmRests,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
  kept?: SeatedHandsThighsSlides,
) => IAutoMovieMotionHumanPosture {
  const toward: ReturnType<typeof prepareTowardThighs> =
    prepareTowardThighs(body, SEATED_HANDS_SIDES, skin);
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    kept?: SeatedHandsThighsSlides,
  ): IAutoMovieMotionHumanPosture => toward(posture, ratio, undefined, kept);
}
