import type { IPatchMesh } from "./IPatchMesh";
import type { IPatchOperators } from "./IPatchOperators";
import type { IPatchRim } from "./IPatchRim";
import type { IPatchSums } from "./IPatchSums";
import { patchNormals } from "./patchNormals";
import { readPatchBend } from "./readPatchBend";

/** Read the curvature sums of a patch and how unevenly they lie. */
export function readPatchSums(
  mesh: IPatchMesh,
  rim: IPatchRim,
  operators: IPatchOperators,
): IPatchSums {
  const normals: Float64Array = patchNormals(mesh.positions, mesh.triangles);
  for (let v: number = 0; v < mesh.fixed; ++v)
    if (rim.order[v]! > 0)
      for (let d: number = 0; d < 3; ++d)
        normals[3 * v + d] = rim.normals[3 * v + d]!;
  const bend: Float64Array = readPatchBend(mesh, rim, operators);
  const sums: Float64Array = operators.areas.map((_, v) =>
    v < mesh.fixed && rim.order[v] === 0
      ? 0
      : bend[3 * v]! * normals[3 * v]! +
        bend[3 * v + 1]! * normals[3 * v + 1]! +
        bend[3 * v + 2]! * normals[3 * v + 2]!,
  );
  const forces: Float64Array = sums.map((sum, v) => {
    let force: number = 0;
    for (const [w, value] of operators.stiffness[v]!) force += value * sums[w]!;
    if (v < mesh.fixed && rim.order[v]! > 0)
      force += operators.stiffness[v]!.get(v)! * (sum - rim.curvatures[v]!);
    return force;
  });
  return { normals, sums, forces };
}
