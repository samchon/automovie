import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    foot.ankle,
    centre,
  );
  return (
    turn: number,
    travel: IAutoMovieVector3,
  ): IAutoMovieMotionHumanFoot.IPlacement => {
    const yaw: IAutoMovieQuaternion = YAW(turn);
    return {
      ankle: AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineQuaternion.rotateVector(yaw, arm),
        ),
        travel,
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(yaw, foot.rotation),
      ),
    };
  };
}

/**
 * The turn about the world's up.
 */
const YAW: (degrees: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
