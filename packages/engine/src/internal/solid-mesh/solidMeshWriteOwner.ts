import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidMesh,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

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
    point: (a: number, b: number): AutoMovieVector3Tuple => {
      const read: IAutoMovieSolidSurface["point"] = surface.point;
      return read === undefined
        ? surface.jet(a, b).p
        : read.call(surface, a, b);
    },
  });
  return mesh.owners.length - 1;
}
