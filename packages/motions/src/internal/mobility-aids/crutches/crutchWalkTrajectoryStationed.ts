import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A frame carried rigidly with the walker from its entry pose to a station.
 *
 *   The frame is displaced by the station's `x` and `z` and turned by its
 *   `turn` about the pivot, p' = p + d + (R - I)(p - pivot).
 *
 * @param start The entry frame.
 * @param pivot The point the turn is about, world metres.
 * @param station The station, or none for the entry frame itself.
 * @returns The carried frame.
 */
export function crutchWalkTrajectoryStationed(
  start: IAutoMovieRigidTransform,
  pivot: IAutoMovieVector3,
  station: IAutoMovieMotionHumanAidWalk.IStation | undefined,
): IAutoMovieRigidTransform {
  if (station === undefined) return start;
  const turn: IAutoMovieQuaternion = turnAbout(station.turn ?? 0);
  return {
    position: AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(pivot, { x: station.x, y: 0, z: station.z }),
      AutoMovieEngineQuaternion.rotateVector(
        turn,
        AutoMovieEngineVector3.subtract(start.position, pivot),
      ),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(turn, start.rotation),
  };
}

/**
 * World vertical.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * The turn about the world vertical by degrees.
 */
const turnAbout: (angle: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle(UP);
