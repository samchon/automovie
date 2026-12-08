import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Read the turn's heading in degrees around world up.
 */
export function yawOf(turn: IAutoMovieQuaternion): number {
  const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    turn,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  return (Math.atan2(ahead.x, ahead.z) * 180) / Math.PI;
}
