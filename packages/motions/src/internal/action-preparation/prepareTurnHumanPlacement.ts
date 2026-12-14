import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A foot's place turned about a vertical axis through a centre, degrees, and
 * moved.
 */
export function prepareTurnHumanPlacement(
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  centre: IAutoMovieVector3,
): (
  turn: number,
  travel: IAutoMovieVector3,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const arm: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    foot.ankle,
    centre,
  );
  return (
    turn: number,
    travel: IAutoMovieVector3,
  ): IAutoMovieMotionHumanFoot.IPlacement => {
    const yaw: IAutoMovieQuaternion = YAW(turn);
    return {
      ankle: AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.add(
          centre,
          AutoMovieCoreQuaternion.rotateVector(yaw, arm),
        ),
        travel,
      ),
      rotation: AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(yaw, foot.rotation),
      ),
    };
  };
}

/**
 * The turn about the world's up.
 */
const YAW: (degrees: number) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
