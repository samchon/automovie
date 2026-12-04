import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  AutoMovieEngineDefaultHumanoidRom,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGymnasticsPalmRise } from "./IGymnasticsPalmRise";

/** Keep the fingers flat by raising the palm heel when wrist extension reaches its limit. */
export function prepareGymnasticsPalmRise(
  side: AutoMovieHumanSide,
  fingers: IAutoMovieVector3,
): (
  goal: IAutoMovieHumanLimbGoal,
  shoulder: IAutoMovieVector3,
  knuckle: IAutoMovieVector3,
) => IGymnasticsPalmRise {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(up, fingers),
  );
  const turned: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  // The fingers' proximal joints and the thumb's distal joint of the hand.
  const proximal: readonly AutoMovieHumanoidBone[] =
    FINGERS.map(
      (finger: string): AutoMovieHumanoidBone =>
        `${side}${finger}Proximal` as AutoMovieHumanoidBone,
    );
  const thumb: AutoMovieHumanoidBone =
    `${side}ThumbDistal` as AutoMovieHumanoidBone;
  return (
    goal: IAutoMovieHumanLimbGoal,
    shoulder: IAutoMovieVector3,
    knuckle: IAutoMovieVector3,
  ): IGymnasticsPalmRise => {
    if (goal.rotation === undefined) return { goal, joints: {} };
    const forearm: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(shoulder, goal.point),
    );
    const extension: number =
      (Math.atan2(
        AutoMovieEngineVector3.dot(forearm, up),
        -AutoMovieEngineVector3.dot(forearm, fingers),
      ) *
        180) /
      Math.PI;
    const rise: number = Math.min(
      KNUCKLE,
      Math.max(
        0,
        extension -
          (WRIST - MARGIN),
      ),
    );
    if (rise <= 0) return { goal, joints: {} };
    const turn: IAutoMovieQuaternion = turned(rise);
    const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      goal.point,
      AutoMovieEngineQuaternion.rotateVector(goal.rotation, knuckle),
    );
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const bone of proximal) joints[bone] = [-rise, 0, 0];
    // The thumb's tip lies ahead of the knuckle line too; its only joint
    // that extends is the interphalangeal, which takes back what of the rise
    // its range allows.
    joints[thumb] = [-Math.min(rise, THUMB_IP), 0, 0];
    return {
      goal: {
        ...goal,
        point: AutoMovieEngineVector3.add(
          pivot,
          AutoMovieEngineQuaternion.rotateVector(
            turn,
            AutoMovieEngineVector3.subtract(goal.point, pivot),
          ),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(turn, goal.rotation),
        ),
      },
      joints,
    };
  };
}

/**
 * The wrist's extension limit, degrees: the hand's flexion range's far end
 * (`AutoMovieEngineDefaultHumanoidRom`, flexion negative toward the back of the hand).
 */
const WRIST: number = -AutoMovieEngineDefaultHumanoidRom.leftHand!.flexion!.min;

/**
 * The knuckles' hyperextension limit, degrees (`AutoMovieEngineDefaultHumanoidRom`, the
 * fingers' proximal joints).
 */
const KNUCKLE: number = -AutoMovieEngineDefaultHumanoidRom.leftIndexProximal!.flexion!.min;

/**
 * The thumb's interphalangeal extension limit, degrees
 * (`AutoMovieEngineDefaultHumanoidRom`).
 */
const THUMB_IP: number = -AutoMovieEngineDefaultHumanoidRom.leftThumbDistal!.flexion!.min;

/**
 * Degrees the wrist is kept inside its limit.
 */
const MARGIN: number = 5;

/**
 * The fingers' proximal joints, whose extension keeps the fingers flat as the
 * palm rises.
 */
const FINGERS: readonly string[] = [
  "Index",
  "Middle",
  "Ring",
  "Little",
];
