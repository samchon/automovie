import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "./humanPostureHeading";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";

/**
 * A posture with its root lowered by the greatest drop its world-anchored
 * planted legs ask through `short`, the prepared knee-flexed reach of
 * `prepareHumanPostureShort`. Only world-anchored plants are lowered for: a
 * leg goal attached to a bone moves with that bone, so the root cannot be
 * solved against it here. A posture with no such plant is returned as is and
 * reads no FK supplier.
 * Parameter body: The performer's body.
 * Returns: The reader of the posture, its root lowered when needed, from the
 * posture and the prepared reach drop of a world-metre hip and ankle.
 */
export function prepareLowerHumanPostureToPlants(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  short: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number,
) => IAutoMovieMotionHumanPosture {
  const hipJoints = prepareHipJoints(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    short: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number,
  ): IAutoMovieMotionHumanPosture => {
    const left: IAutoMovieVector3 | undefined = worldPlant(
      posture.limbs.leftLeg,
    );
    const right: IAutoMovieVector3 | undefined = worldPlant(
      posture.limbs.rightLeg,
    );
    if (left === undefined && right === undefined) return posture;
    const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipJoints(
      posture.root,
      humanPostureHeading(posture),
      posture.joints.hips,
    );
    let drop: number = 0;
    if (left !== undefined) drop = Math.max(drop, short(hips.left, left));
    if (right !== undefined) drop = Math.max(drop, short(hips.right, right));
    return drop === 0
      ? posture
      : { ...posture, root: { ...posture.root, y: posture.root.y - drop } };
  };
}

/**
 * The point of a world-anchored plant, read before hip FK; undefined for a
 * leg with no such plant. A present plant always holds a point.
 */
function worldPlant(
  goal: IAutoMovieHumanLimbGoal | undefined,
): IAutoMovieVector3 | undefined {
  return goal?.planted === true && goal.on === undefined
    ? goal.point
    : undefined;
}
