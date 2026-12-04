import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { prepareMeasureHumanReach } from "../../internal/reach-placement/prepareMeasureHumanReach";
import { prepareResolveHumanTrunk } from "./prepareResolveHumanTrunk";

/*
 * A limb's reach toward a point on a posture.
 * Parameter body: The body.
 * Parameter limb: The limb.
 * Returns: The check's reader, at the posture, whose limb goals are not read,
 * and the point the limb's end (the wrist or the ankle) is asked to take, world
 * metres.
 */
export function prepareCheckHumanReach(
  body: IAutoMovieMotionHumanBody,
  limb: IAutoMovieMotionHumanReach.Limb,
): (
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
) => IAutoMovieMotionHumanReach.ICheck {
  const left: boolean = limb.startsWith("left");
  if (limb.endsWith("Leg")) {
    const leg: number = body.measure.thigh + body.measure.shank;
    const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
    const measure: ReturnType<typeof prepareMeasureHumanReach> =
      prepareMeasureHumanReach(leg);
    return (
      posture: IAutoMovieMotionHumanPosture,
      point: IAutoMovieVector3,
    ): IAutoMovieMotionHumanReach.ICheck => {
      const hips: ReturnType<ReturnType<typeof prepareHipJoints>> = hipsOf(
        posture.root,
        humanPostureHeading(posture),
        posture.joints.hips,
      );
      return measure(left ? hips.left : hips.right, point);
    };
  }
  const arm: number = body.measure.upperArm + body.measure.forearm;
  const requested: readonly AutoMovieHumanoidBone[] = left
    ? LEFT_SHOULDER
    : RIGHT_SHOULDER;
  const upper: number = left
    ? AutoMovieEngineBoneIndex.leftUpperArm
    : AutoMovieEngineBoneIndex.rightUpperArm;
  const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(body, requested);
  const measure: ReturnType<typeof prepareMeasureHumanReach> =
    prepareMeasureHumanReach(arm);
  return (
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
  ): IAutoMovieMotionHumanReach.ICheck => {
    const bones: IAutoMovieResolvedBones = trunk(posture);
    const shoulder: IAutoMovieResolvedBone | undefined = bones[upper];
    if (shoulder === undefined)
      throw new Error(
        `The rig lacks ${left ? "left" : "right"}UpperArm, so it has no shoulder`,
      );
    return measure(shoulder.worldPosition, point);
  };
}

/*
 * The left arm's goal-independent root, with canonical FK owning its ancestry.
 */
const LEFT_SHOULDER: readonly AutoMovieHumanoidBone[] = ["leftUpperArm"];

/*
 * The right arm's.
 */
const RIGHT_SHOULDER: readonly AutoMovieHumanoidBone[] = ["rightUpperArm"];
