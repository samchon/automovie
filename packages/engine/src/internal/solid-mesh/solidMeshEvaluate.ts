import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidMesh,
} from "@automovie/interface";

export function solidMeshEvaluate(
  mesh: IAutoMovieSolidMesh.IMesh,
  index: number,
): AutoMovieVector3Tuple {
  const c: number[] = mesh.coordinates.slice(3 * index, 3 * index + 3);
  return mesh.owners[c[0]!]!.point(c[1]!, c[2]!);
}
