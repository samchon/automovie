import { boundMeshFace } from "./boundMeshFace";

/** Return the bounds, centre and ordinal of one retained face for a sheet refit. */
export function boxMeshFace(...args: Parameters<typeof boundMeshFace>): ReturnType<typeof boundMeshFace> {
  return boundMeshFace(...args);
}
