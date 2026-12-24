import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

// Blender a9adc6870907 camera.cc:303–327. Behind the lens has negative depth.
export function axialDepth(
  camera: IAutoMovieResolvedCamera,
  target: IAutoMovieVector3,
): number {
  return AutoMovieGeometryVector3.dot(
    AutoMovieGeometryQuaternion.rotateVector(camera.rotation, {
      x: 0,
      y: 0,
      z: -1,
    }),
    AutoMovieGeometryVector3.subtract(target, camera.position),
  );
}
