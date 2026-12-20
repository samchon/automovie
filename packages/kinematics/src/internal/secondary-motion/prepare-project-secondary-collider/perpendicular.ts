import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

const cross = AutoMovieGeometryVector3.cross;
const normalize = AutoMovieGeometryVector3.normalize;

/**
 * A fixed unit direction normal to a nonzero direction.
 */
export function perpendicular(direction: IAutoMovieVector3): IAutoMovieVector3 {
  return normalize(
    cross(
      direction,
      Math.abs(normalize(direction).x) < 0.9
        ? { x: 1, y: 0, z: 0 }
        : { x: 0, y: 1, z: 0 },
    ),
  );
}
