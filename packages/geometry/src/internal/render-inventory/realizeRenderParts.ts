import type { IAutoMovieModel, IAutoMovieRealizeGeometry } from "@automovie/interface";

import * as AutoMovieGeometryPrimitiveMeshingOperations from "../../operations/AutoMovieGeometryPrimitiveMeshingOperations";

const realizeGeometry = AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometry;

/** Reuse realizations of identical meshes and repeated parts. */
export function realizeRenderParts(
  model: IAutoMovieModel,
  repeats: Int32Array,
  source?: {
    readonly model: IAutoMovieModel;
    readonly parts: readonly IAutoMovieRealizeGeometry.IResult[];
  },
): IAutoMovieRealizeGeometry.IResult[] {
  const parts: IAutoMovieRealizeGeometry.IResult[] = [];
  for (const [at, part] of model.parts.entries()) {
    const first: number = repeats[at]!;
    if (first !== at) parts.push(parts[first]!);
    else if (source && source.model.parts[at]?.geometry === part.geometry)
      parts.push(source.parts[at]!);
    else parts.push(realizeGeometry(part.geometry));
  }
  return parts;
}
