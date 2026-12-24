
import { solidMeshWriteEmit } from "./solidMeshWriteEmit";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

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
