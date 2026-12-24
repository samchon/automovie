import type {
  IAutoMovieMesh,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import type { IFlatFaceBuffers } from "./IFlatFaceBuffers";
import { appendFlatFace } from "./appendFlatFace";

/**
 * Mesh the hull of a point set face by face.
 *
 * A hull's faces are convex, and it states their normals and the distance within
 * which it joined points into one face, so nothing is asked of them again.
 */
export function buildConvexHull(
  points: readonly IAutoMovieVector3[],
): IAutoMovieMesh {
  const hull: IAutoMoviePhysicalHullFaces.IHull =
    buildPhysicalHullFaces(points, false);
  if (hull.faces.length === 0)
    throw new Error("A convex hull needs points spanning positive volume.");
  const buffers: IFlatFaceBuffers = {
    positions: [],
    normals: [],
    uvs: [],
    indices: [],
  };
  hull.faces.forEach(
    ({ loop, normal }: IAutoMoviePhysicalHullFaces.IFace, face: number): void =>
      appendFlatFace(buffers, loop, normal, face),
  );
  return { ...buffers, skin: null };
}
