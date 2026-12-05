import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The roll of a foot's rotation about its forward axis, degrees, as
 * `rotation` takes it: the rise of its lateral axis.
 * Parameter rotation: The foot's rotation.
 * Returns: Degrees.
 */
export function humanFootRoll(rotation: IAutoMovieQuaternion): number {
  const lateral: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 1,
      y: 0,
      z: 0,
    },
  );
  return (Math.asin(Math.max(-1, Math.min(1, lateral.y))) * 180) / Math.PI;
}
