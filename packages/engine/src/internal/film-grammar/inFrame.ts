import {
  IAutoMovieCamera,
  IAutoMovieVector3,
  type IAutoMovieResolvedCamera,
} from "@automovie/interface";

import { projectToNdc } from "../camera-projection/projectToNdc";
import type { INdcPoint } from "../camera-projection/INdcPoint";

/**
 * Whether `point` is inside the camera's frustum, near and far included.
 */
export function inFrame(
  resolved: IAutoMovieResolvedCamera,
  point: IAutoMovieVector3,
  camera: IAutoMovieCamera,
  halfY: number,
  aspect: number,
): boolean {
  const projected: INdcPoint = projectToNdc(
    resolved,
    point,
    halfY,
    aspect,
  );
  if (projected.depth < camera.near || projected.depth > camera.far)
    return false;
  return Math.abs(projected.ndcX) <= 1 && Math.abs(projected.ndcY) <= 1;
}
