import { prepareMeshSheet } from "../../internal/mesh-follow/operations/prepareMeshSheet";

/** Index incident faces while retaining original ordinals after repeated-row faces are skipped. */
export function prepareSheet(...args: Parameters<typeof prepareMeshSheet>): ReturnType<typeof prepareMeshSheet> {
  return prepareMeshSheet(...args);
}
