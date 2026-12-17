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
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HUMAN_ARM_SWING_SPAN } from "../../arm-trajectory/swing/HUMAN_ARM_SWING_SPAN";
import { humanArmSwingPrecision } from "../../arm-trajectory/swing/humanArmSwingPrecision";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanColliderPlacementPlace } from "../../collider-placement/prepareHumanColliderPlacementPlace";

/**
 * Find an outward shoulder swing that clears a single rigid attachment from
 * the lap. The prop is expressed in the wrist frame, so closing the fingers
 * and placing the seated pelvis do not change the attachment. Only the
 * carrying arm moves. The endpoint bracket certifies one crossing, not
 * global feasibility for arbitrary prop shapes.
 *
 * @returns Extra abduction in degrees, or undefined without a clear bracket.
 */
export function seatedAttachmentAbduction(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  seated: IAutoMovieMotionHumanPosture,
  attachment: IAutoMovieMotionHumanColliders.IFramed,
  entered: number,
  minimum: number,
): number | undefined {
  if (!(minimum >= 0 && minimum <= HUMAN_ARM_SWING_SPAN)) return undefined;
  const { pose: attached, shapes }: IAutoMovieMotionHumanColliders.IFramed = attachment;
  if (shapes.length === 0) return minimum;
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const upper: AutoMovieHumanoidBone = `${side}UpperArm`;
  const handIndex: number = AutoMovieCoreBoneIndex[hand];
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    hand,
  ]);
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)(seated).pose;
  const lap: readonly AutoMovieHumanoidBone[] = [
    "hips",
    "leftUpperLeg",
    "rightUpperLeg",
    "leftLowerLeg",
    "rightLowerLeg",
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
        distances.push(
          (frame: IAutoMovieRigidTransform, best: number): number =>
            distance(frame, obstacle.pose, best),
        );
      }
  const angles: readonly [number, number, number] = seated.joints[upper]!;
  function clearance(delta: number): number {
    const moved: IAutoMovieJointPose = body.projection.values(
      upper,
      angles[0],
      entered + delta,
      angles[2],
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
  if (!(low < 0) || minimum === HUMAN_ARM_SWING_SPAN) return undefined;
  const high: number = clearance(HUMAN_ARM_SWING_SPAN);
  if (!(high >= 0)) return undefined;
  return AutoMovieCoreMath.bracketedCrossing({
    f: clearance,
    past: (value: number): boolean => value >= 0,
    low: minimum,
    high: HUMAN_ARM_SWING_SPAN,
    known: { low, high },
    tolerance: humanArmSwingPrecision(body),
  }).high;
}
