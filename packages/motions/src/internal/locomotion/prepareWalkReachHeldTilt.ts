import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import type { IPrepareWalkReachHeldTiltResult as ITiltResult } from "./IPrepareWalkReachHeldTiltResult";
import type { IPrepareWalkReachHeldTiltTrunk as ITiltTrunk } from "./IPrepareWalkReachHeldTiltTrunk";

/*
 * The pelvis tilted with the trunk about the hips, the tilt a walk's ground
 * solve settles its lowering on (`walkReach.ground`'s `tilt`).
 */

/**
 * A pelvis tilted with the trunk about the hips, as
 * `HumanTrunkPose.pivot` tilts a posture: the hips bone stays and
 * the hip joints turn about it.
 * Parameter body: The body.
 * Returns: The pelvis's world rotation and the tilted hip joints, read at the
 * upright root, world metres, the heading, degrees, the upright hip joints under
 * that root, world metres, and the posture's added pitch and roll, degrees.
 */
export function prepareWalkReachHeldTilt(
  body: IAutoMovieMotionHumanBody,
): (
  root: IAutoMovieVector3,
  yaw: number,
  joints: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  trunk: ITiltTrunk,
) => ITiltResult {
  const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  return (
    root: IAutoMovieVector3,
    yaw: number,
    joints: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
    trunk: ITiltTrunk,
  ): ITiltResult => {
    const upright: IAutoMovieQuaternion = humanPostureHeading({
      yaw,
      pitch: 0,
      roll: 0,
    });
    const rotation: IAutoMovieQuaternion = humanPostureHeading({
      yaw,
      pitch: trunk.pitch,
      roll: trunk.roll,
    });
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      rotation,
      AutoMovieEngineQuaternion.inverse(upright),
    );
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      root,
      AutoMovieEngineQuaternion.rotateVector(upright, rest),
    );
    function tilted(joint: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(joint, centre),
        ),
      );
    }
    return {
      rotation,
      hips: { left: tilted(joints.left), right: tilted(joints.right) },
    };
  };
}
