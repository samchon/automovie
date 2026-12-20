import { prepareSurfaceGround as internalPrepareSurfaceGround } from "../internal/surface-ground/prepareSurfaceGround";
import { upwardNormal as internalUpwardNormal } from "../internal/surface-ground/upwardNormal";

/** Shared surface ground operations. */
export namespace AutoMovieGeometrySurfaceGroundOperations {
  export const prepareSurfaceGround = internalPrepareSurfaceGround;
  export const upwardNormal = internalUpwardNormal;
}
