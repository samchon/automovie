import { spreadMeshSheet } from "../../internal/mesh-follow/operations/spreadMeshSheet";

/** Visit connected faces inside a ball until the visitor stops the walk. */
export function spread(...args: Parameters<typeof spreadMeshSheet>): boolean {
  return spreadMeshSheet(...args);
}
