import type { IAutoMovieMesh } from "@automovie/interface";

import { mergeMeshes } from "../mesh-building/mergeMeshes";
import type { IModelForm } from "../model-form/IModelForm";

/**
 * Keep the rest cells even when straight edges of an extrusion need more
 * vertices to bend. Its prisms share the leaf frame, so their drawings and
 * corresponding deltas can be joined without changing any physical cell.
 */
export function fitPartDrawings(
  rest: readonly IModelForm[],
  drawn: readonly IModelForm[],
): readonly IModelForm[] {
  if (drawn.length === rest.length) return drawn;
  if (drawn.length < rest.length)
    throw new RangeError("The drawing leaves a rest cell without a face.");
  const last = rest.length - 1;
  const meshes = drawn.slice(last).map(({ geometry }): IAutoMovieMesh => {
    if (geometry.type !== "mesh") throw new RangeError("Expected an extrusion drawing.");
    return geometry.mesh;
  });
  const targets = meshes[0]!.targets!.map(({ name }, index) => {
    const rows = meshes.map((mesh) => mesh.targets![index]!);
    return {
      name,
      positions: rows.flatMap((row) => Array.from(row.positions)),
      normals: rows.every((row) => row.normals)
        ? rows.flatMap((row) => Array.from(row.normals!))
        : null,
    };
  });
  return [
    ...drawn.slice(0, last),
    { ...rest[last]!, geometry: { type: "mesh", mesh: { ...mergeMeshes(meshes), targets } } },
  ];
}
