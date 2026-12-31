import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The turn by an angle in radians about a unit axis. */
export function turnAbout(
  axis: IAutoMovieVector3,
  angle: number,
): IAutoMovieQuaternion {
  const sine: number = AutoMovieGeometryMath.sin(angle / 2);
  return {
    x: axis.x * sine,
    y: axis.y * sine,
    z: axis.z * sine,
    w: AutoMovieGeometryMath.cos(angle / 2),
  };
}
