import { measureMeshFace } from "../../internal/mesh-follow/operations/measureMeshFace";

/** Write barycentric shares and return the squared distance to the face. */
export function measure(...args: Parameters<typeof measureMeshFace>): number {
  return measureMeshFace(...args);
}
