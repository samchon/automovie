import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import type { IHumanPoseBones } from "../../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareRefitHumanPosture } from "../../../posture/internal/prepareRefitHumanPosture";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";

/*
 * Observe the palm for one synchronous candidate search. A leg with a world
 * goal is fitted before the arms in the ordinary solve, so every candidate
 * can start from that exact placed stance when no other limb couples it.
 */
export function prepareHumanAidWalkGripPalm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  arm: IAutoMovieHumanLimbGoal,
) => IAutoMovieResolvedBone {
  const hand: "leftHand" | "rightHand" =
    side === "left" ? "leftHand" : "rightHand";
  const place: IHumanPoseBones = preparePoseBones(body, [hand]);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const refit: ReturnType<typeof prepareRefitHumanPosture> =
    prepareRefitHumanPosture(body);
  const goalOf = (
    arm: IAutoMovieHumanLimbGoal,
  ): IAutoMovieMotionHumanPosture["limbs"] =>
    side === "left" ? { leftArm: arm } : { rightArm: arm };
  return (
    posture: IAutoMovieMotionHumanPosture,
    arm: IAutoMovieHumanLimbGoal,
  ): IAutoMovieResolvedBone => {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = posture.limbs;
    let pose: IAutoMoviePose;
    if (
      posture.rotation === undefined &&
      posture.digits === undefined &&
      limbs.leftArm === undefined &&
      limbs.rightArm === undefined &&
      limbs.leftLeg?.on === undefined &&
      limbs.rightLeg?.on === undefined
    ) {
      const stance: IAutoMoviePose = resolve(posture).pose;
      pose = refit(stance, goalOf(arm), {}).pose;
    } else
      pose = resolve({
        ...posture,
        limbs: { ...limbs, ...goalOf(arm) },
      }).pose;
    return place(pose)[AutoMovieEngineBoneIndex[hand]]!;
  };
}
