import { findMeshPlace } from "../../internal/mesh-follow/operations/findMeshPlace";

/** Find the nearest face below an exclusive squared distance, breaking ties by face order. */
export function find(...args: Parameters<typeof findMeshPlace>): ReturnType<typeof findMeshPlace> {
  return findMeshPlace(...args);
}
