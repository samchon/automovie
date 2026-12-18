import { AutoMovieCoreGeometry } from "@automovie/core";
import type { IAutoMovieMesh, IAutoMovieModelPart } from "@automovie/interface";

/** The triangles a part is drawn with, where it stands in the model. */
export function meshArchetypePart(part: IAutoMovieModelPart): IAutoMovieMesh {
  const { value } = AutoMovieCoreGeometry.realizeGeometry(part.geometry);
  if (value === null) throw new Error(`"${part.id}" draws no mesh`);
  return part.transform === null
    ? value.mesh
    : AutoMovieCoreGeometry.transformMesh(value.mesh, part.transform);
}
