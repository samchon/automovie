
import { solidMeshTessellatePoint } from "./solidMeshTessellatePoint";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

export function solidMeshWriteOwner(
  mesh: IAutoMovieSolidMesh.IMesh,
  surface: IAutoMovieSolidSurface,
): number {
  const known: number = mesh.owners.findIndex(
    (o: IAutoMovieSolidMesh.IOwner): boolean => o.name === surface.name,
  );
  if (known >= 0) return known;
  mesh.owners.push({
    name: surface.name,
    surface,
    point: (
      a: number,
      b: number,
    ): ReturnType<IAutoMovieSolidMesh.IOwner["point"]> =>
      solidMeshTessellatePoint(surface, a, b),
  });
  return mesh.owners.length - 1;
}
