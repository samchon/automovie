import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { humanSkinPhysicalRows } from "./humanSkinPhysicalRows";

// Publish the indexed topology on the newly decoded meshes before any
// texture chart duplicates a row. The archive needs no per-row JSON table.
export function attachRegisteredSkinTopology(
  prepared: IAutoMovieHumanPreparedSkin,
): IAutoMovieHumanPreparedSkin {
  humanSkinPhysicalRows(prepared, (mesh, rows): void => {
    mesh.physicalVertices = rows;
  });
  return prepared;
}
