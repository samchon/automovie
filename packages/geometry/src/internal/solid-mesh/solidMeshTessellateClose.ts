import type {
  IAutoMovieSolidMesh,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { solidMeshWriteEmit } from "./solidMeshWriteEmit";

export function solidMeshTessellateClose(
  mesh: IAutoMovieSolidMesh.IMesh,
  triangles: readonly [number, number, number][],
  surface: IAutoMovieSolidSurface,
  inverted: boolean,
): void {
  if (triangles.length === 0) return;
  solidMeshWriteEmit(
    mesh,
    triangles,
    -surface.orientation * (inverted ? -1 : 1),
    true,
  );
}
