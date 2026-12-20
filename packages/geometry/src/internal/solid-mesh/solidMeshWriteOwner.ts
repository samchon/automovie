import type {
  IAutoMovieSolidMesh,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { ISolidMeshWithAuthorities } from "./ISolidMeshWithAuthorities";
import { SOLID_MESH_AUTHORITIES } from "./SOLID_MESH_AUTHORITIES";
import { solidMeshTessellatePoint } from "./solidMeshTessellatePoint";

export function solidMeshWriteOwner(
  mesh: ISolidMeshWithAuthorities,
  surface: IAutoMovieSolidSurface,
): number {
  const known: number = mesh.owners.findIndex(
    (o: IAutoMovieSolidMesh.IOwner): boolean => o.name === surface.name,
  );
  if (known >= 0) return known;
  // A rollback truncates owners. The next committed registration overwrites
  // the abandoned ordinal, and rows may only use the final owner's range.
  const authorities: IAutoMovieSolidSurface[] | undefined = mesh[SOLID_MESH_AUTHORITIES];
  if (authorities !== undefined) authorities[mesh.owners.length] = surface;
  mesh.owners.push({
    name: surface.name,
    point: (
      a: number,
      b: number,
    ): ReturnType<IAutoMovieSolidMesh.IOwner["point"]> =>
      solidMeshTessellatePoint(surface, a, b),
  });
  return mesh.owners.length - 1;
}
