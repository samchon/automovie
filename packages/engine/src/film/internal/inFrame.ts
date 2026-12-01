import type { IAutoMovieResolvedCamera } from "@automovie/interface";
import { IAutoMovieCamera, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineProjection } from "../AutoMovieEngineProjection";
import type { INdcPoint } from "./INdcPoint";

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
  const projected: INdcPoint = AutoMovieEngineProjection.projectToNdc(
    resolved,
    point,
    halfY,
    aspect,
  );
  if (projected.depth < camera.near || projected.depth > camera.far)
    return false;
  return Math.abs(projected.ndcX) <= 1 && Math.abs(projected.ndcY) <= 1;
}
