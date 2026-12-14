import type {
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A world point's plan position, planar `y` holding world Z.
 */
export function planPoint(point: IAutoMovieVector3): IAutoMoviePlanarPoint {
  return { x: point.x, y: point.z };
}
