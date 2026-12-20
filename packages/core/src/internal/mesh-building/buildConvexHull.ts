import { AutoMovieGeometryConvexHullOperations } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPolyhedron } from "./buildPolyhedron";

const buildPhysicalHullFaces = AutoMovieGeometryConvexHullOperations.buildPhysicalHullFaces;

export function buildConvexHull(
  points: readonly IAutoMovieVector3[],
): IAutoMovieMesh {
  const hull: IAutoMoviePhysicalHullFaces.IHull =
    buildPhysicalHullFaces(points);
  if (hull.faces.length === 0)
    throw new Error("A convex hull needs points spanning positive volume.");
  return buildPolyhedron(
    hull.faces.map(
      (face: IAutoMoviePhysicalHullFaces.IFace): readonly IAutoMovieVector3[] =>
        face.loop,
    ),
  );
}
