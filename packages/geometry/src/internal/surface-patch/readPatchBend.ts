import type { IPatchMesh } from "./IPatchMesh";
import type { IPatchOperators } from "./IPatchOperators";
import type { IPatchRim } from "./IPatchRim";

/**
 * The Laplacian of the position at every vertex, `(flux - K x) / area`: twice
 * the mean curvature times the normal. On the boundary it holds only where the
 * flux through the rim is known.
 */
export function readPatchBend(
  mesh: IPatchMesh,
  rim: IPatchRim,
  { stiffness, areas }: IPatchOperators,
): Float64Array {
  const { positions } = mesh;
  const bend: Float64Array = new Float64Array(positions.length);
  bend.set(rim.flux);
  stiffness.forEach((row, v): void => {
    for (const [w, value] of row)
      for (let d: number = 0; d < 3; ++d)
        bend[3 * v + d]! -= value * positions[3 * w + d]!;
    for (let d: number = 0; d < 3; ++d) bend[3 * v + d]! /= areas[v]!;
  });
  return bend;
}
