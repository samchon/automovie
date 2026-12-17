import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanLimbChain } from "./humanLimbChain";
import { prepareHumanAttachmentBones } from "./prepareHumanAttachmentBones";

/**
 * A limb goal in world terms: unchanged when it has no `on` bone, otherwise
 * its point and bend carried from the bone's posed frame to the world
 * (`p_world = P + R p`) and its rotation composed after the bone's (`R q`),
 * with the bone placed by the given pose. The attachment is refused for a
 * bone of the limb's own chain (its upper bone, its lower bone or its end),
 * because fitting the limb moves that bone and the goal would chase itself.
 * Parameter body: The performer's body.
 * Parameter limb: The limb the goal is for.
 * Returns: The reader of the goal with world point, bend and rotation and no
 * `on`, from the pose that places the attachment bone, before the limb is
 * fitted, the goal, attached or not, and an optional exact FK containing the
 * attachment bone for this body/pose and canonical mappings, shared only
 * within the current fit operation. A caller repeating the placement at
 * other points can take the same frame's point reader.
 * When the goal is attached to a bone of its own limb's
 * chain, or to a bone the rig lacks.
 */
export function prepareHumanLimbGoalWorld(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  readAuthored?: () => IAutoMovieResolvedBones,
  readPoint?: (place: IPlace) => void,
) => IAutoMovieHumanLimbGoal {
  const own: IAutoMoviePlantChain = humanLimbChain(limb);
  const attached: ReturnType<typeof prepareHumanAttachmentBones> = prepareHumanAttachmentBones(
    body,
  );
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
    readAuthored?: () => IAutoMovieResolvedBones,
    readPoint?: (place: IPlace) => void,
  ): IAutoMovieHumanLimbGoal => {
    const on: AutoMovieHumanoidBone | undefined = goal.on;
    if (on === undefined) {
      readPoint?.(worldPoint);
      return goal;
    }
    if (on === own.upper || on === own.lower || on === own.effector)
      throw new Error(
        `A ${limb} goal cannot be attached to ${on}, a bone of its own chain`,
      );
    const frame: IAutoMovieResolvedBone | undefined = (
      readAuthored === undefined ? attached(pose, on) : readAuthored()
    )[AutoMovieCoreBoneIndex[on]];
    if (frame === undefined)
      throw new Error(`A ${limb} goal is attached to ${on}, which the rig lacks`);
    readPoint?.((point: IAutoMovieVector3): IAutoMovieVector3 =>
      placePoint(frame, point),
    );
    const { on: _attached, clearanceOn, ...rest }: IAutoMovieHumanLimbGoal =
      goal;
    const collider: ReturnType<typeof clearanceOnReader> | undefined =
      clearanceOn === undefined ? undefined : clearanceOnReader(frame);
    return {
      ...rest,
      point: placePoint(frame, goal.point),
      bend: placePoint(frame, goal.bend),
      ...(clearanceOn === undefined
        ? {}
        : {
            clear: [...(rest.clear ?? []), ...clearanceOn.clear.map(collider!)],
            rests: [...(rest.rests ?? []), ...clearanceOn.rests.map(collider!)],
          }),
      ...(goal.rotation === undefined
        ? {}
        : {
            rotation: AutoMovieCoreQuaternion.normalize(
              AutoMovieCoreQuaternion.multiply(
                frame.worldRotation,
                goal.rotation,
              ),
            ),
          }),
    };
  };
}

type IPlace = (point: IAutoMovieVector3) => IAutoMovieVector3;

function worldPoint(point: IAutoMovieVector3): IAutoMovieVector3 {
  return point;
}

/**
 * A point of a bone's frame in the world.
 */
function placePoint(
  frame: IAutoMovieResolvedBone,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    frame.worldPosition,
    AutoMovieCoreQuaternion.rotateVector(frame.worldRotation, point),
  );
}

/**
 * A collider of a bone's frame in the world.
 */
function clearanceOnReader(
  frame: IAutoMovieResolvedBone,
): (
  segment: IAutoMovieMotionHumanColliders.IPlaced,
) => IAutoMovieMotionHumanColliders.IPlaced {
  type IPlaced = IAutoMovieMotionHumanColliders.IPlaced;
  const placed: Map<IPlaced, IPlaced> = new Map<IPlaced, IPlaced>();
  return (
    segment: IAutoMovieMotionHumanColliders.IPlaced,
  ): IAutoMovieMotionHumanColliders.IPlaced => {
    const prior: IAutoMovieMotionHumanColliders.IPlaced | undefined = placed.get(
      segment,
    );
    if (prior !== undefined) return prior;
    const next: IAutoMovieMotionHumanColliders.IPlaced = {
      ...segment,
      pose: {
        position: placePoint(frame, segment.pose.position),
        rotation: AutoMovieCoreQuaternion.normalize(
          AutoMovieCoreQuaternion.multiply(
            frame.worldRotation,
            segment.pose.rotation,
          ),
        ),
      },
    };
    placed.set(segment, next);
    return next;
  };
}
