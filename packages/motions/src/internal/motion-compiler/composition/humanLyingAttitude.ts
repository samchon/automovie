import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";

/**
 * The whole-body attitude of a lying body at a heading and a turn about its own
 * long axis: `Ry(yaw) Rx(-90) Ry(turn)`, degrees, as the posture's yaw, pitch
 * and roll.
 *
 * @param props The heading and the turn.
 * @returns The posture's yaw, pitch and roll.
 */
export function humanLyingAttitude(
  props: IAutoMovieMotionHumanPose.ILying,
): Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> {
  const { yaw, pitch, roll }: ReturnType<typeof humanPostureHeadingAngles> =
    humanPostureHeadingAngles(
      AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.multiply(ABOUT_UP(props.yaw), LAID),
        ABOUT_UP(props.turn),
      ),
    );
  return { yaw, pitch, roll };
}

/** A turn about world +Y, degrees. */
const ABOUT_UP: (angleDeg: number) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

/** A standing body laid on its back: a quarter turn back about +X. */
const LAID: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle({
  x: 1,
  y: 0,
  z: 0,
})(-90);
