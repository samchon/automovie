import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTurnHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "./humanPostureHeading";

/**
 * A posture's root and world limb goals after its whole-body `rotation` : the
 * root's position goes round the rotation's point and its rotation becomes the
 * turn times the heading, and each world limb goal's point and bend go round
 * the same point and its rotation is composed after the turn. A goal attached
 * to a bone (`on`) is kept, since its bone moves with the turned body already.
 * A planted goal refuses the turn unless the rotation keeps it (`planted:
 * true`): then it stays in the world and its limb is re-solved onto it. Without
 * a rotation the root is the posture's own and the goals are returned
 * unchanged.
 *
 * The root's rotation is composed as a quaternion and never read back into
 * Euler angles, so a turn through the vertical keeps every digit, which the
 * heading's angles lose near a pitch of 90 degrees
 * (`humanPostureHeading.angles`).
 * Parameter posture: The posture.
 * Returns: Its root's world position and rotation and its limb goals, turned.
 * When the posture has a rotation and a planted world goal,
 * naming the limb: a rigid turn of the body cannot keep a plant.
 */
export function turnHumanPosture(
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanTurnHumanPosture.ITurned {
  const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
  const rotation: IAutoMovieHumanPostureRotation | undefined = posture.rotation;
  if (rotation === undefined)
    return { position: posture.root, rotation: heading, limbs: posture.limbs };
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    rotation.turn,
  );
  // Bound after narrowing: the hoisted `round` below reads it.
  const about: IAutoMovieVector3 = rotation.about;
  function round(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      about,
      AutoMovieEngineQuaternion.rotateVector(
        turn,
        AutoMovieEngineVector3.subtract(point, about),
      ),
    );
  }
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = Object.fromEntries(
    (
      Object.entries(posture.limbs) as [
        AutoMovieHumanLimb,
        IAutoMovieHumanLimbGoal,
      ][]
    ).map(([limb, goal]): [AutoMovieHumanLimb, IAutoMovieHumanLimbGoal] => {
      if (goal.on !== undefined) return [limb, goal];
      if (goal.planted === true && rotation.planted === true)
        return [limb, goal];
      if (goal.planted === true)
        throw new Error(
          `The ${limb} goal is planted in the world and cannot turn with the whole body's rotation`,
        );
      return [
        limb,
        {
          ...goal,
          point: round(goal.point),
          bend: round(goal.bend),
          ...(goal.rotation === undefined
            ? {}
            : {
                rotation: AutoMovieEngineQuaternion.multiply(
                  turn,
                  goal.rotation,
                ),
              }),
        },
      ];
    }),
  );
  return {
    position: round(posture.root),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(turn, heading),
    ),
    limbs,
  };
}
