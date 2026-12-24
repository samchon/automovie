import { listDeformedTriangleFaults } from "./listDeformedTriangleFaults";

/** Throw at the first triangle that lost its area or its side. */
export function assertDeformedTriangles(
  source: ArrayLike<number>,
  target: readonly number[],
  indices: ArrayLike<number>,
  cofactors: readonly (readonly number[])[],
): void {
  for (
    const { reason } of
    listDeformedTriangleFaults(source, target, indices, cofactors)
  )
    throw new Error(reason);
}
