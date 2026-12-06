import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, AutoMovieHumanSide, IAutoMovieMotionHumanBend, IAutoMovieVector3 } from "@automovie/interface";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import type { IHumanBendCarried as ICarried } from "../bend-search/IHumanBendCarried";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";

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
