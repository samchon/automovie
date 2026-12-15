import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../IHumanPoseBones";
import { preparePoseBones } from "../preparePoseBones";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import type { IFitted } from "./IFitted";
import { angle } from "./angle";
import { departureOf } from "./departureOf";
import type { GraspStance } from "./GraspStance";

/**
 * Fit one key, admitting all digit goals when the full pose is requested.
 * General judges receive the full body. Internal tool judges use only the
 * hand frame, so the dependency-aware arm route can omit unrelated digits.
 */
export function prepareFit(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  key: IAutoMovieMotionHumanGrasp.IKey,
  reference: IAutoMovieHumanLimbReference | undefined,
  full: boolean,
  handJudge?: boolean,
  stance?: GraspStance,
) => IFitted {
  const left: boolean = side === "left";
  const upperBone: AutoMovieHumanoidBone = left
    ? "leftUpperArm"
    : "rightUpperArm";
  const lowerBone: AutoMovieHumanoidBone = left
    ? "leftLowerArm"
    : "rightLowerArm";
  const handBone: AutoMovieHumanoidBone = left ? "leftHand" : "rightHand";
  const chain: readonly AutoMovieHumanoidBone[] = [
    upperBone,
    lowerBone,
    handBone,
  ];
  const upperPlace: number = AutoMovieCoreBoneIndex[upperBone];
  const lowerPlace: number = AutoMovieCoreBoneIndex[lowerBone];
  const handPlace: number = AutoMovieCoreBoneIndex[handBone];
  const readArm: IHumanPoseBones = preparePoseBones(body, chain);
  const readBody: IHumanPoseBones = preparePoseBones(body);
  const resolveChain: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, chain);
  const resolveBody: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);

  /**
   * The hand's characteristic length a rotation's miss is carried over,
   * millimetres.
   */
  const lever: number = 1000 * body.measure.hand;

  // One key pose fitted, its elbow left to the body (`elbow`): the pose and
  // the error the arm leaves there, in millimetres of the hand: the
  // position's miss, plus the rotation's miss carried to the hand's length
  // as an arc (the rotation in radians times the hand's characteristic
  // length, which makes a pose error dimensionally homogeneous; Angeles,
  // Fundamentals of Robotic Mechanical Systems, the characteristic length of
  // a manipulator's Jacobian). The rotation is the fit's own optimal value
  // where it reports one: the least hand error over the arm's legal
  // swivels, continuous in the key (Berge's maximum theorem), where a
  // quantity read at the chosen swivel jumps wherever two swivels trade
  // places. The elbow's departure from `bend` is measured for the report and
  // costs nothing.
  return (
    key: IAutoMovieMotionHumanGrasp.IKey,
    reference: IAutoMovieHumanLimbReference | undefined,
    full: boolean,
    handJudge: boolean = false,
    stance?: GraspStance,
  ): IFitted => {
    // A key another action asks is fitted as that action fits its pose:
    // its own goal, on its own arm solution, not the grasp's.
    const anchored: IAutoMovieHumanLimbReference | undefined =
      key.reference === false ? undefined : reference;
    const arm: boolean = key.judge === undefined || handJudge;
    const partial: boolean = !full && arm;
    const goal: IAutoMovieHumanLimbGoal = {
      ...(key.goal ?? {
        point: key.wrist.point,
        rotation: key.wrist.rotation,
        bend: key.bend,
        elbow: "strain",
      }),
      ...(anchored === undefined ? {} : { reference: anchored }),
    };
    const limbs: typeof key.posture.limbs = left
      ? { ...key.posture.limbs, leftArm: goal }
      : { ...key.posture.limbs, rightArm: goal };
    const resolved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      stance !== undefined
        ? stance(limbs)
        : (partial && key.posture.digits !== undefined ? resolveChain : resolveBody)(
            { ...key.posture, limbs },
          );
    const pose: IAutoMoviePose = resolved.pose;
    const bones: IAutoMovieResolvedBones = arm
      ? readArm(pose)
      : readBody(pose);
    const hand: IAutoMovieResolvedBone = bones[handPlace]!;

    // The reports: the elbow's departure from the hint and the hand's
    // rotation error where the solver reports none.
    const departure: number = departureOf(
      bones[upperPlace]!.worldPosition,
      bones[lowerPlace]!.worldPosition,
      hand.worldPosition,
      key.bend,
    );
    const dot: number = Math.min(
      1,
      Math.abs(
        hand.worldRotation.x * key.wrist.rotation.x +
          hand.worldRotation.y * key.wrist.rotation.y +
          hand.worldRotation.z * key.wrist.rotation.z +
          hand.worldRotation.w * key.wrist.rotation.w,
      ),
    );
    return {
      pose,
      shown: { point: hand.worldPosition, rotation: hand.worldRotation },
      miss:
        ((((left ? resolved.values.leftArm : resolved.values.rightArm)
          ?.error ?? angle(dot)) *
          Math.PI) /
          180) *
          lever +
        1000 *
          AutoMovieCoreVector3.length(
            AutoMovieCoreVector3.subtract(
              hand.worldPosition,
              key.wrist.point,
            ),
          ),
      departure,
      judged: key.judge === undefined ? 0 : key.judge(bones),
    };
  };
}
