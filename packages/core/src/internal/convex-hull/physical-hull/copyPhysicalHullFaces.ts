import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { installPhysicalHullTables } from "./installPhysicalHullTables";

/** Copy the incidence graph by identity, including distinct coincident vertices. */
export function copyPhysicalHullFaces(
  source: IAutoMoviePhysicalHullFaces.IHull,
): IAutoMoviePhysicalHullFaces.IHull {
  const copies: Map<IAutoMovieVector3, IAutoMovieVector3> = new Map();
  const vertex = (point: IAutoMovieVector3): IAutoMovieVector3 => {
    let copy: IAutoMovieVector3 | undefined = copies.get(point);
    if (copy === undefined) {
      copy = { x: point.x, y: point.y, z: point.z };
      copies.set(point, copy);
    }
    return copy;
  };
  const hull: IAutoMoviePhysicalHullFaces.IHull = {
    faces: source.faces.map(
      (
        face: IAutoMoviePhysicalHullFaces.IFace,
      ): IAutoMoviePhysicalHullFaces.IFace => ({
        normal: { ...face.normal },
        offset: face.offset,
        loop: face.loop.map(vertex),
      }),
    ),
    vertices: source.vertices.map(vertex),
    centre: { ...source.centre },
    radius: source.radius,
    depth: source.depth,
    // A buried input can be absent from both the vertex list and every loop.
    buried: source.buried,
    tolerance: source.tolerance,
  };
  installPhysicalHullTables(hull);
  return hull;
}
