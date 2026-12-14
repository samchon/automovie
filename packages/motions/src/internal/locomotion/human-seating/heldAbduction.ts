import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HUMAN_ARM_SWING_SPAN } from "../../arm-trajectory/swing/HUMAN_ARM_SWING_SPAN";
import { humanArmSwingPrecision } from "../../arm-trajectory/swing/humanArmSwingPrecision";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanColliderPlacementPlace } from "../../collider-placement/prepareHumanColliderPlacementPlace";

/**
 * Let a seated carrying arm out far enough for its attached solids to clear
 * the lap. The seated legs stay fixed while the upper arm turns. Only a
 * recorded single-hand grip fixes the prop relative to this hand alone.
 */
export function heldAbduction(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  seated: IAutoMovieMotionHumanPosture,
  entered: number,
  minimum: number,
): number {
  const { body, entry } = context;
  const subject: string | undefined = entry.holds[side];
  if (
    subject === undefined ||
    entry.holdSites?.[side] === undefined ||
    entry.holds[side === "left" ? "right" : "left"] === subject ||
    minimum >= HUMAN_ARM_SWING_SPAN
  ) return minimum;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const shapes: readonly IAutoMoviePhysicalShape[] = reader.prop.shapes ?? [];
  if (shapes.length === 0 || reader.prop.fixed || reader.prop.motion !== undefined)
    return minimum;

  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const upper: AutoMovieHumanoidBone = `${side}UpperArm`;
  const handIndex: number = AutoMovieCoreBoneIndex[hand];
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [hand]);
  const attached: IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareRelative(
      AutoMovieCoreRigidTransform.bone(read(entry.pose)[handIndex]!),
    )(reader.frame(entry.time));
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)(seated).pose;
  const lap: readonly AutoMovieHumanoidBone[] = [
    "hips", "leftUpperLeg", "rightUpperLeg", "leftLowerLeg", "rightLowerLeg",
  ];
  const segments: readonly IAutoMovieMotionHumanColliders.ISegment[] =
    body.colliders.segments.filter(
      (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
        lap.includes(segment.bone as AutoMovieHumanoidBone),
    );
  const place: ReturnType<typeof prepareHumanColliderPlacementPlace> =
    prepareHumanColliderPlacementPlace(segments);
  const distances: ((frame: IAutoMovieRigidTransform, best: number) => number)[] = [];
  for (const obstacle of place(preparePoseBones(body, lap)(pose)))
    for (const shape of obstacle.shapes)
      for (const carried of shapes) {
        const distance: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapePairDistance> =
          AutoMovieCorePhysics.preparePhysicalShapePairDistance(carried, shape);
        distances.push((frame: IAutoMovieRigidTransform, best: number): number =>
          distance(frame, obstacle.pose, best));
      }
  const angles: readonly [number, number, number] = seated.joints[upper]!;
  function clearance(delta: number): number {
    const moved: IAutoMovieJointPose = body.projection.values(
      upper, angles[0], entered + delta, angles[2],
    );
    const joints: IAutoMovieJointPose[] = pose.joints.map(
      (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
        joint.bone === upper ? moved : joint,
    );
    const frame: IAutoMovieRigidTransform =
      AutoMovieCoreRigidTransform.prepareCompose(
        AutoMovieCoreRigidTransform.bone(read({ ...pose, joints })[handIndex]!),
      )(attached);
    let gap: number = Infinity;
    for (const distance of distances) gap = Math.min(gap, distance(frame, gap));
    return gap - AutoMovieCoreFilmTolerance.SELF;
  }
  const low: number = clearance(minimum);
  if (low >= 0) return minimum;
  const high: number = clearance(HUMAN_ARM_SWING_SPAN);
  if (high < 0) return minimum;
  return AutoMovieCoreMath.bracketedCrossing({
    f: clearance,
    past: (value: number): boolean => value >= 0,
    low: minimum,
    high: HUMAN_ARM_SWING_SPAN,
    known: { low, high },
    tolerance: humanArmSwingPrecision(body),
  }).high;
}
