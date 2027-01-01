import { boxMeshSheet } from "../../internal/mesh-follow/operations/boxMeshSheet";
import { boxMeshFace } from "../boxMeshFace";

/** Index the retained faces by their neutral axis-aligned bounds. */
export function box(...args: Parameters<typeof boxMeshSheet>): ReturnType<typeof boxMeshSheet> {
  return boxMeshSheet(...args);
}

export namespace box {
  export type IEntry = boxMeshSheet.IEntry;

  /** Read the three corners once to bound one indexed triangle. */
  export const face = boxMeshFace;
}
