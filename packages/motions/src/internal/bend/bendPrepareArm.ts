import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import type { IHumanBendCarried as ICarried } from "../bend-search/IHumanBendCarried";
import { YAW } from "../body-kinematics/human-posture-heading/YAW";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";

/**
 * An elbow's bend hint from a preset.
 */
export function bendPrepareArm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  preset: IAutoMovieMotionHumanBend.Arm | IAutoMovieMotionHumanBend.IShares,
  out: number,
): (posture: ICarried) => IAutoMovieVector3 {
  const shares: IAutoMovieMotionHumanBend.IShares =
    typeof preset === "string" ? AutoMovieMotionHumanBend.ARM[preset] : preset;
  const shoulder: IAutoMovieVector3 =
    body.rest[
      side === "left"
        ? AutoMovieCoreBoneIndex.leftUpperArm
        : AutoMovieCoreBoneIndex.rightUpperArm
    ]!;
  const sign: number = side === "left" ? 1 : -1;
  const length: number = body.measure.upperArm;
  const elbow: IAutoMovieVector3 = {
    x: shoulder.x + sign * (shares.out + out) * length,
    y: shoulder.y + shares.up * length,
    z: shoulder.z + shares.forward * length,
  };
  return (posture: ICarried): IAutoMovieVector3 => {
    // An upright carrier needs only its world-up turn. A translation
    // without a turn needs no quaternion at all.
    if ((posture.pitch ?? 0) === 0 && (posture.roll ?? 0) === 0)
      return AutoMovieCoreVector3.add(
        posture.root,
        posture.yaw === 0
          ? elbow
          : AutoMovieCoreQuaternion.rotateVector(
              AutoMovieCoreQuaternion.normalize(YAW(posture.yaw)),
              elbow,
            ),
      );
    return AutoMovieCoreVector3.add(
      posture.root,
      AutoMovieCoreQuaternion.rotateVector(
        humanPostureHeading({
          yaw: posture.yaw,
          pitch: posture.pitch ?? 0,
          roll: posture.roll ?? 0,
        }),
        elbow,
      ),
    );
  };
}
