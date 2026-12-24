import type { IPatchMesh } from "./IPatchMesh";
import type { IPatchOperators } from "./IPatchOperators";
import type { IPatchRim } from "./IPatchRim";

/**
 * Change of the Laplacian at each vertex with the displacement of each free
 * vertex, one row per vertex. The rows of rim vertices that keep only their
 * place are empty, since no curvature is read there.
 */
export function readPatchChange(
  { fixed }: IPatchMesh,
  rim: IPatchRim,
  { stiffness, areas }: IPatchOperators,
): Map<number, number>[] {
  return stiffness.map((row, v) => {
    const out: Map<number, number> = new Map();
    if (v >= fixed || rim.order[v]! > 0)
      for (const [w, value] of row)
        if (w >= fixed) out.set(w - fixed, -value / areas[v]!);
    return out;
  });
}
