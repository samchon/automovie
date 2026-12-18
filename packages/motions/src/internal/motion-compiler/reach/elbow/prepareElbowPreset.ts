import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BEND_ARM_SHARES } from "../../../bend/HUMAN_BEND_ARM_SHARES";
import { YAW } from "../../../body-kinematics/human-posture-heading/YAW";
import { humanPostureHeading } from "../../../body-kinematics/humanPostureHeading";

/**
 * Read the point an elbow bends toward in a named pose.
 *
 * The point lies beside the shoulder's rest place by shares of the upper arm's
 * length, mirrored for the right arm, and the trunk's root carries it.
 *
 * @param body The performer.
 * @param side The arm.
 * @param preset The pose's name or its shares.
 * @param out The share of the upper arm by which the elbow stands wider.
 * @returns The reader of the point, world metres, from the posture's root and
 *   heading.
 */
export function prepareElbowPreset(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  preset: IAutoMovieMotionHumanBend.Arm | IAutoMovieMotionHumanBend.IShares = "hang",
  out: number = 0,
): (posture: IElbowCarrier) => IAutoMovieVector3 {
  const shares: IAutoMovieMotionHumanBend.IShares =
    typeof preset === "string" ? HUMAN_BEND_ARM_SHARES[preset] : preset;
  const shoulder: IAutoMovieVector3 =
    body.rest[AutoMovieCoreBoneIndex[`${side}UpperArm`]]!;
  const sign: number = side === "left" ? 1 : -1;
  const length: number = body.measure.upperArm;
  const elbow: IAutoMovieVector3 = {
    x: shoulder.x + sign * (shares.out + out) * length,
    y: shoulder.y + shares.up * length,
    z: shoulder.z + shares.forward * length,
  };
  return ({ root, yaw, pitch = 0, roll = 0 }: IElbowCarrier): IAutoMovieVector3 => {
    // An upright trunk turns about the world's vertical alone.
    if (pitch === 0 && roll === 0)
      return AutoMovieCoreVector3.add(
        root,
        yaw === 0
          ? elbow
          : AutoMovieCoreQuaternion.rotateVector(
              AutoMovieCoreQuaternion.normalize(YAW(yaw)),
              elbow,
            ),
      );
    return AutoMovieCoreVector3.add(
      root,
      AutoMovieCoreQuaternion.rotateVector(
        humanPostureHeading({ yaw, pitch, roll }),
        elbow,
      ),
    );
  };
}

/** The root and heading that carry the elbow; an absent pitch or roll is 0. */
type IElbowCarrier = Pick<IAutoMovieMotionHumanPosture, "root" | "yaw"> &
  Partial<Pick<IAutoMovieMotionHumanPosture, "pitch" | "roll">>;
