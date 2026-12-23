import type { IAutoMovieCompilerEnvironment, IAutoMovieModel } from "@automovie/interface";

import { materialSound } from "../physical-material/materialSound";
import { prepareGroundTriangles } from "../graded-ground/prepareGroundTriangles";
import { tessellateGround } from "../graded-ground/tessellateGround";
import { identity } from "../rigid-transforms/transform/identity";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentMaterial } from "./environmentMaterial";

export function terrainDrawing(
  { placement, origin, rule, faces, finish }: IEnvironmentState.ITerrain,
): IAutoMovieCompilerEnvironment.IDraw {
  const { ground, triangles } = prepareGroundTriangles(rule);
  const meshes = tessellateGround(ground, triangles, faces.map(({ pieces, finish }) => ({ pieces, drawn: !!finish })));
  const model: IAutoMovieModel = { id: placement, name: placement, origin: "generated", asset: null,
    body: null, skeleton: null, parts: [], materials: [], acoustic: materialSound(finish.material) };
  for (const [index, mesh] of meshes.entries()) {
    if (!mesh) continue;
    const face = faces[index];
    const id = face?.name ?? "ground";
    const { positions } = mesh;
    for (let i = 0; i < positions.length; i += 3) {
      positions[i] = positions[i]! - origin.x;
      positions[i + 1] = positions[i + 1]! - origin.y;
      positions[i + 2] = positions[i + 2]! - origin.z;
    }
    model.materials.push(environmentMaterial(id, face?.finish ?? finish));
    model.parts.push({ id, name: id, material: id, transform: identity(), attachedBone: null,
      geometry: { type: "mesh", mesh: { ...mesh, uvs: null, skin: null } } });
  }
  return { placement, model };
}
