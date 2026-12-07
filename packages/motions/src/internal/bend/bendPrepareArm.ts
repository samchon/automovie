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
  return (posture: ICarried): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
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
}
