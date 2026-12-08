import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The turn of the swing about its axis at an angle from the vertical, radians,
 * from the angle it starts at.
 */
export function prepareForceExchangeTurnAt(
  axis: IAutoMovieVector3,
  start: number,
): (angle: number) => IAutoMovieQuaternion {
  const about: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  return (angle: number): IAutoMovieQuaternion =>
    about(((angle - start) * 180) / Math.PI);
}
