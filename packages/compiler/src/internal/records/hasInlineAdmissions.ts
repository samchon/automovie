import type { IEdge } from "./IEdge";

/** A declaration supplied within a computation can carry its own admission findings. */
export function hasInlineAdmissions(edge: IEdge): boolean {
  return (edge.type === "record" && edge.record.inlineAdmissions === true) ||
    (edge.inner.length > 0 && edge.inner.some((root) => !!root.told?.length));
}
