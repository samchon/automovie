import { prepareMeshFollow } from "../../internal/mesh-follow/operations/prepareMeshFollow";

/** Bind points to a neutral sheet for repeated poses, optionally reusing its topology and bounds. */
export function prepare(...args: Parameters<typeof prepareMeshFollow>): ReturnType<typeof prepareMeshFollow> {
  return prepareMeshFollow(...args);
}
