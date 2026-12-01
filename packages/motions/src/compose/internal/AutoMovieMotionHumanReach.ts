import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanTrunk } from "../../everyday/internal/HumanTrunk";
import { hipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";

/*
 * Whether a limb can put its end on a point, and what happens when it cannot.
 *
 * An arm's end is its wrist and its root the shoulder joint; a leg's end is its
 * ankle and its root the hip joint. The end reaches every point no farther from
 * the root than the limb's two segments laid straight (the upper arm and the
 * forearm, the thigh and the shank). A goal beyond that leaves the inverse
 * kinematics with a straight limb that stops short, so a law decides beforehand
 * by one of three policies:
 *
 * - `refuse`: the action is not planned, and the error states the limb, the goal
 *   and the shortfall in millimetres; the choice for a contact that must be met
 *   (a handshake, a grasp, a strike on a person).
 * - `lean`: the trunk tips forward about the hips by the smallest pitch that
 *   brings the shoulder within reach, up to LEAN_LIMIT; the choice for a
 *   reach a person would bend into (a table, an offered object). It refuses
 *   when that limit is not enough, and for a leg, which has no lean.
 * - `clamp`: the goal moves along its line from the root onto the sphere of the
 *   limb's reach; the choice for a goal with no contact (a point in the air, a
 *   gesture, a drill without a target).
 */
export namespace AutoMovieMotionHumanReach {

  /*
   * The most a `lean` adds to the trunk's forward pitch, degrees (provisional):
   * about what a standing person bends into a reach before stepping closer
   * instead.
   */
  export const LEAN_LIMIT: number = 45;

  /*
   * The reach from a root joint to a point.
   * Parameter root: The limb's root joint, world metres.
   * Parameter length: The limb's two segments laid straight, metres.
   * Parameter point: The point the limb's end is asked to take, world metres.
   * Returns: The check.
   */
  export function measure(
    root: IAutoMovieVector3,
    length: number,
    point: IAutoMovieVector3,
  ): IAutoMovieMotionHumanReach.ICheck {
    const distance: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(point, root),
    );
    return {
      root,
      length,
      distance,
      shortfall: Math.max(0, distance - length),
    };
  }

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
  export function check(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    limb: IAutoMovieMotionHumanReach.Limb,
    point: IAutoMovieVector3,
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
  ): IAutoMovieMotionHumanReach.ICheck {
    return checkOn(body, posture, limb, point, resolution);
  }

  /*
   * Bind only unchanged body/limb demand for varying raw root observations.
   */
  export function prepareCheck(
    body: IAutoMovieMotionHumanBody,
    limb: IAutoMovieMotionHumanReach.Limb,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
  ) => IAutoMovieMotionHumanReach.ICheck {
    const read: ReturnType<typeof HumanTrunk.prepareResolve> | undefined =
      limb.endsWith("Arm")
        ? HumanTrunk.prepareResolve(
            body,
            SHOULDERS[limb === "leftArm" ? "left" : "right"],
          )
        : undefined;
    return (
      posture: IAutoMovieMotionHumanPosture,
      point: IAutoMovieVector3,
      resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
    ): IAutoMovieMotionHumanReach.ICheck =>
      checkOn(body, posture, limb, point, resolution, read);
  }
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

/*
 * Preserve cold and prepared root/length policy before the common sphere
 * measure.
 */
function checkOn(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  limb: IAutoMovieMotionHumanReach.Limb,
  point: IAutoMovieVector3,
  resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
  read?: ReturnType<typeof HumanTrunk.prepareResolve>,
): IAutoMovieMotionHumanReach.ICheck {
  const side: AutoMovieHumanSide = limb.startsWith("left") ? "left" : "right";
  if (limb.endsWith("Leg"))
    return AutoMovieMotionHumanReach.measure(
      hipJoints(
        body,
        posture.root,
        humanPostureHeading(posture),
        posture.joints.hips,
        prepareHumanPoseResolution.read(resolution),
      )[side],
      body.measure.thigh + body.measure.shank,
      point,
    );
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    read === undefined
      ? HumanTrunk.resolve(
          body,
          posture,
          undefined,
          resolution,
          SHOULDERS[side],
        )
      : read(posture, resolution);
  const shoulder: IAutoMovieResolvedBone | undefined = bones.get(
    `${side}UpperArm`,
  );
  if (shoulder === undefined)
    throw new Error(`The rig lacks ${side}UpperArm, so it has no shoulder`);
  return AutoMovieMotionHumanReach.measure(
    shoulder.worldPosition,
    body.measure.upperArm + body.measure.forearm,
    point,
  );
}
