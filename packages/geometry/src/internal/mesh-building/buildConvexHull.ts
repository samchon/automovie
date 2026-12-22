import type {
  IAutoMovieMesh,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { buildPolyhedron } from "./buildPolyhedron";

export function buildConvexHull(
  points: readonly IAutoMovieVector3[],
): IAutoMovieMesh {
  const hull: IAutoMoviePhysicalHullFaces.IHull =
    buildPhysicalHullFaces(points, false);
  if (hull.faces.length === 0)
    throw new Error("A convex hull needs points spanning positive volume.");
  return buildPolyhedron(
    hull.faces.map(
      (face: IAutoMoviePhysicalHullFaces.IFace): readonly IAutoMovieVector3[] =>
        face.loop,
    ),
  );
}
