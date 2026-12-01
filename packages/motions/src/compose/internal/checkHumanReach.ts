import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { resolveHumanTrunk } from "./resolveHumanTrunk";
import { hipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { measureHumanReach } from "./measureHumanReach";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * A limb's reach toward a point on a posture.
 * Parameter body: The body.
 * Parameter posture: The posture; its limb goals are not read.
 * Parameter limb: The limb.
 * Parameter point: The point the limb's end (the wrist or the ankle) is asked to
 * take, world metres.
 * Returns: The check.
 */
export function checkHumanReach(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  limb: IAutoMovieMotionHumanReach.Limb,
  point: IAutoMovieVector3,
): IAutoMovieMotionHumanReach.ICheck {
  const side: AutoMovieHumanSide = limb.startsWith("left") ? "left" : "right";
  if (limb.endsWith("Leg"))
    return measureHumanReach(
      hipJoints(
        body,
        posture.root,
        humanPostureHeading(posture),
        posture.joints.hips,
      )[side],
      body.measure.thigh + body.measure.shank,
      point,
    );
  const bones: IAutoMovieResolvedBones = resolveHumanTrunk(
    body,
    posture,
    undefined,
    SHOULDERS[side],
  );
  const shoulder: IAutoMovieResolvedBone | undefined =
    bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]];
  if (shoulder === undefined)
    throw new Error(`The rig lacks ${side}UpperArm, so it has no shoulder`);
  return measureHumanReach(
    shoulder.worldPosition,
    body.measure.upperArm + body.measure.forearm,
    point,
  );
}

/*
 * Actual goal-independent arm roots, with canonical FK owning their ancestry.
 */
const SHOULDERS: Readonly<
  Record<AutoMovieHumanSide, readonly AutoMovieHumanoidBone[]>
> = {
  left: ["leftUpperArm"],
  right: ["rightUpperArm"],
};
