import { frameMeshFace } from "../../internal/mesh-follow/operations/frameMeshFace";

/** Return local axes along, off and across the face, or null for a collapsed face. */
export function frame(...args: Parameters<typeof frameMeshFace>): ReturnType<typeof frameMeshFace> {
  return frameMeshFace(...args);
}
