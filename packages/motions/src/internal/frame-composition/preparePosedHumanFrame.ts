import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";

/**
 * A posture whose joints are all written, as a pose.
 */
export function preparePosedHumanFrame({
  skeleton: { id },
}: IAutoMovieMotionHumanBody): (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMoviePose {
  const halfDegToRad: number = AutoMovieEngineQuaternion.DEG2RAD * 0.5;
  return (posture: IAutoMovieMotionHumanPosture): IAutoMoviePose => {
    let rotation: IAutoMovieQuaternion;
    if (posture.pitch === 0 && posture.roll === 0) {
      if (posture.yaw === 0) {
        rotation = { x: 0, y: 0, z: 0, w: 1 };
      } else {
        const half: number = posture.yaw * halfDegToRad;
        rotation = { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
      }
    } else {
      rotation = humanPostureHeading(posture);
    }
    const source: IAutoMovieMotionHumanPosture["joints"] = posture.joints;
    const joints: IAutoMovieJointPose[] = [];
    for (const key in source) {
      if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
      const bone: AutoMovieHumanoidBone = key as AutoMovieHumanoidBone;
      const tuple: readonly [number, number, number] = source[bone]!;
      joints.push({
        bone,
        flexion: tuple[0],
        abduction: tuple[1],
        twist: tuple[2],
      });
    }
    return {
      skeleton: id,
      root: AutoMovieEngineTransform.of(posture.root, rotation),
      joints,
    };
  };
}
