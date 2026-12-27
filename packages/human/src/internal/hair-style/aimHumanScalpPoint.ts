import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanScalpPoint,
} from "@automovie/interface";

/**
 * Unit direction of a scalp point from the middle of the head: forward, up and
 * to the right.
 *
 * @param mirror One as written, minus one for the other side of the head.
 */
export function aimHumanScalpPoint(
  point: IAutoMovieHumanScalpPoint,
  mirror: 1 | -1,
): AutoMovieVector3Tuple {
  const bearing: number = point.bearing * Math.PI / 180;
  const elevation: number = point.elevation * Math.PI / 180;
  const level: number = AutoMovieGeometryMath.cos(elevation);
  return [
    level * AutoMovieGeometryMath.cos(bearing),
    AutoMovieGeometryMath.sin(elevation),
    mirror * level * AutoMovieGeometryMath.sin(bearing),
  ];
}
