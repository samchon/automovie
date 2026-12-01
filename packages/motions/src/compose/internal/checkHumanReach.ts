import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { resolveHumanTrunk } from "./resolveHumanTrunk";
import { hipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { readHumanPoseResolution } from "../../posture/internal/readHumanPoseResolution";
import { measureHumanReach } from "./measureHumanReach";

/*
 * A limb's reach toward a point on a posture.
 * Parameter body: The body.
 * Parameter posture: The posture; its limb goals are not read.
 * Parameter limb: The limb.
 * Parameter point: The point the limb's end (the wrist or the ankle) is asked to
 * take, world metres.
 * Parameter resolution: Optional exact FK source borrowed only by this current
 * same-body observation.
 * Returns: The check.
 */
export function checkHumanReach(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  limb: IAutoMovieMotionHumanReach.Limb,
  point: IAutoMovieVector3,
  resolution?: IAutoMoviePoseResolution.ISource,
): IAutoMovieMotionHumanReach.ICheck {
  const side: AutoMovieHumanSide = limb.startsWith("left") ? "left" : "right";
  if (limb.endsWith("Leg"))
    return measureHumanReach(
      hipJoints(
        body,
        posture.root,
        humanPostureHeading(posture),
        posture.joints.hips,
        readHumanPoseResolution(resolution),
      )[side],
      body.measure.thigh + body.measure.shank,
      point,
    );
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    resolveHumanTrunk(body, posture, undefined, resolution, SHOULDERS[side]);
  const shoulder: IAutoMovieResolvedBone | undefined = bones.get(
    `${side}UpperArm`,
  );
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
  Record<AutoMovieHumanSide, ReadonlySet<AutoMovieHumanoidBone>>
> = {
  left: new Set<AutoMovieHumanoidBone>(["leftUpperArm"]),
  right: new Set<AutoMovieHumanoidBone>(["rightUpperArm"]),
};
