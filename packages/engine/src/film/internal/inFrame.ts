import type { IAutoMovieResolvedCamera } from "@automovie/interface";
import { IAutoMovieCamera, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineFilm } from "../AutoMovieEngineFilm";
import type { IInFrameProjected } from "./IInFrameProjected";

/*
 * Whether `point` is inside the camera's frustum, near and far included.
 */
export function inFrame(
  resolved: IAutoMovieResolvedCamera,
  point: IAutoMovieVector3,
  camera: IAutoMovieCamera,
  halfY: number,
  aspect: number,
): boolean {
  const projected: IInFrameProjected = AutoMovieEngineFilm.projectToNdc(
    resolved,
    point,
    halfY,
    aspect,
  );
  if (projected.depth < camera.near || projected.depth > camera.far)
    return false;
  return Math.abs(projected.ndcX) <= 1 && Math.abs(projected.ndcY) <= 1;
}
