import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { humanSkinPhysicalRows } from "./humanSkinPhysicalRows";

// Publish the indexed topology on the newly decoded meshes before any
// texture chart duplicates a row. The archive needs no per-row JSON table.
export function attachRegisteredSkinTopology(
  prepared: IAutoMovieHumanPreparedSkin,
): IAutoMovieHumanPreparedSkin {
  const { bodyMesh, eyeMeshes, mouthMeshes } = prepared;
  bodyMesh.physicalVertices = humanSkinPhysicalRows(bodyMesh, "body");
  for (const { mesh, name } of [...eyeMeshes, ...mouthMeshes])
    mesh.physicalVertices = humanSkinPhysicalRows(mesh, name);
  return prepared;
}
