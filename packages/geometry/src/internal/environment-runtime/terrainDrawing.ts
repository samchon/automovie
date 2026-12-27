import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieModel,
} from "@automovie/interface";

import { prepareGroundTriangles } from "../graded-ground/prepareGroundTriangles";
import { tessellateGround } from "../graded-ground/tessellateGround";
import { materialSound } from "../physical-material/materialSound";
import { prepareLocalDirection } from "../rigid-transforms/rigidTransform/prepareLocalDirection";
import { prepareLocalPoint } from "../rigid-transforms/rigidTransform/prepareLocalPoint";
import { identity } from "../rigid-transforms/transform/identity";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentMaterial } from "./environmentMaterial";

/**
 * Draw a terrain. Where its tolerance takes more triangles than there is room for it is
 * as fine as it got, and that is told.
 */
export function terrainDrawing(
  { placement, frame, rule, faces, finish }: IEnvironmentState.ITerrain, tell: (
    fault: EnvironmentFault,
  ) => void = () => {},
): IAutoMovieCompilerEnvironment.IDraw {
  const { ground, triangles } = prepareGroundTriangles(rule);
  if (triangles.miss !== null)
    tell(new EnvironmentFault(["rule", "tolerance"],
      `The drawn terrain may miss its ground by ${triangles.miss} m, more than its tolerance of ${rule.tolerance} m, because finer triangles find no room`,
      undefined, `Give a tolerance of ${triangles.miss} m, or a smaller or smoother terrain.`, triangles.miss));
  const meshes = tessellateGround(
    ground,
    triangles,
    faces.map(({ pieces, finish }) => ({ pieces, drawn: !!finish })),
  );
  const model: IAutoMovieModel = {
    id: placement,
    name: placement,
    origin: "generated",
    asset: null,
    body: null,
    parts: [],
    materials: [],
    acoustic: materialSound(finish.material),
  };
  for (const [index, mesh] of meshes.entries()) {
    if (!mesh) continue;
    const face = faces[index];
    const id = face?.name ?? "ground";
    for (
      const [values, own] of
      [[mesh.positions, prepareLocalPoint(frame)], [mesh.normals, prepareLocalDirection(frame)]] as const
    )
      for (let i = 0; values && i < values.length; i += 3) {
        const { x, y, z } = own({
          x: values[i]!,
          y: values[i + 1]!,
          z: values[i + 2]!,
        });
        [values[i], values[i + 1], values[i + 2]] = [x, y, z];
      }
    model.materials.push(environmentMaterial(id, face?.finish ?? finish));
    model.parts.push({
      id,
      name: id,
      material: id,
      transform: identity(),
      attachedBone: null,
      geometry: { type: "mesh", mesh: { ...mesh, uvs: null, skin: null } },
    });
  }
  return { placement, model };
}
