import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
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
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm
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
      return AutoMovieEngineVector3.add(
        posture.root,
        posture.yaw === 0
          ? elbow
          : AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.normalize(YAW(posture.yaw)),
              elbow,
            ),
      );
    return AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(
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
