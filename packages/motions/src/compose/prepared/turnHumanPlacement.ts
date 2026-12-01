import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A foot's place turned about a vertical axis through a centre, degrees, and
 * moved.
 */
export function turnHumanPlacement(
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  centre: IAutoMovieVector3,
  turn: number,
  travel: IAutoMovieVector3,
): IAutoMovieMotionHumanFoot.IPlacement {
  const yaw: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 1, z: 0 },
    turn,
  );
  return {
    ankle: AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineQuaternion.rotateVector(
          yaw,
          AutoMovieEngineVector3.subtract(foot.ankle, centre),
        ),
      ),
      travel,
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(yaw, foot.rotation),
    ),
  };
}
