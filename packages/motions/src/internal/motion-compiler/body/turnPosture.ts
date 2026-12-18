import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTurnHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPostureHeading } from "./readPostureHeading";

/**
 * Turn a posture's root and world limb goals about its whole-body rotation.
 *
 * The root goes around the rotation's point and its rotation becomes the turn
 * followed by the posture's heading; each free world limb goal's point, bend
 * and rotation go around the same point. A goal attached to a bone (`on`) is
 * kept, and a planted world goal refuses the turn. The quaternion composition
 * uses `AutoMovieCoreQuaternion.multiply`, `normalize` and `rotateVector`, and
 * `AutoMovieCoreVector3`, without converting the turn back to Euler angles.
 */
export function turnPosture(
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanTurnHumanPosture.ITurned {
  const heading: IAutoMovieQuaternion = readPostureHeading(posture);
  const rotation: IAutoMovieHumanPostureRotation | undefined = posture.rotation;
  if (rotation === undefined)
    return { position: posture.root, rotation: heading, limbs: posture.limbs };
  const turn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.normalize(
    rotation.turn,
  );
  const about: IAutoMovieVector3 = rotation.about;
  function round(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      about,
      AutoMovieCoreQuaternion.rotateVector(
        turn,
        AutoMovieCoreVector3.subtract(point, about),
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
                rotation: AutoMovieCoreQuaternion.multiply(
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
    rotation: AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(turn, heading),
    ),
    limbs,
  };
}
