import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidMesh,
} from "@automovie/interface";

export function solidMeshWriteVertex(
  mesh: IAutoMovieSolidMesh.IMesh,
  p: Readonly<AutoMovieVector3Tuple>,
  owner: number,
  a: number,
  b: number,
): number {
  mesh.positions.push(p[0], p[1], p[2]);
  mesh.coordinates.push(owner, a, b);
  return mesh.positions.length / 3 - 1;
}
