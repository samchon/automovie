import { boundMeshFace } from "../internal/mesh-follow/operations/boundMeshFace";

/** Return one retained face's bounds, centre and ordinal from its three rows. */
export function boxMeshFace(...args: Parameters<typeof boundMeshFace>): ReturnType<typeof boundMeshFace> {
  return boundMeshFace(...args);
}
