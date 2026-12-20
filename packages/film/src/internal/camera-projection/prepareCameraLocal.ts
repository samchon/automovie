import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";


/** Prepare a reader of world positions in the resolved camera's frame. */
export function prepareCameraLocal(
  camera: IAutoMovieResolvedCamera,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  return AutoMovieGeometryRigidTransform.prepareLocalPoint(camera);
}
