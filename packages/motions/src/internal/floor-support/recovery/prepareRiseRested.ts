import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLowerHumanPosture } from "../../body-kinematics/prepareLowerHumanPosture";
import type { PalmRests as SeatedHandsThighsPalmRests } from "../../seated-placement/seated-hands-thighs/PalmRests";
import type { Slides as SeatedHandsThighsSlides } from "../../seated-placement/seated-hands-thighs/Slides";
import { prepareRested as seatedHandsPrepareRested } from "../../body-kinematics/seated-hands/prepareRested";

/**
 * Keep a rise's planted legs reachable before resting its hands on the same
 * lowered body's thighs or armrests. Both phases use this owner so their actual
 * hip and hand observations can borrow one synchronous FK workspace; current
 * joints and limb fits still run normally.
 * Parameter body: The unchanged body for this evaluation.
 * Parameter rests: Optional world-metre armrest points, otherwise thighs.
 * Parameter yaw: The seat heading, degrees about +Y.
 * Parameter palms: The flat palms and the thigh skin the rise prepared once
 * (`prepareSeatedPalms`): the palm's reach is its flat shape's alone and the
 * skin rides its thigh, so no read measures either again.
 * Returns: From the current authored root, trunk and planted leg goals, the
 * existing hand-rest progress (endpoint rules belong to
 * `seatedHands.prepareRested`) and each palm's slide along its thigh the rise
 * keeps from where it rested (`seated.prepareEntered`), so a bearing hand stays
 * where it rests as the trunk leans over it, the same canonical lowered and
 * hand-rested posture as the two original operations.
 */
export function prepareRiseRested(
  body: IAutoMovieMotionHumanBody,
  rests: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> | undefined,
  yaw: number,
  palms?: SeatedHandsThighsPalmRests,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
  kept?: SeatedHandsThighsSlides,
) => IAutoMovieMotionHumanPosture {
  const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)();
  const rested: ReturnType<typeof seatedHandsPrepareRested> =
    seatedHandsPrepareRested(body, rests, yaw, palms);
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    kept?: SeatedHandsThighsSlides,
  ): IAutoMovieMotionHumanPosture =>
    ratio <= 0 ? lower(posture) : rested(lower(posture), ratio, kept);
}
