import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { installPhysicalHullTables } from "./installPhysicalHullTables";

/**
 * Translate a built convex hull by `-by` in O(V + F), preserving face order,
 * normals, radii, depth, buried depth and tolerance. The tables of the source are
 * never read, and those of the result wait for their first reader.
 */
export function shiftPhysicalHullFaces(
  source: IAutoMoviePhysicalHullFaces.IHull,
  by: IAutoMovieVector3,
): IAutoMoviePhysicalHullFaces.IHull {
  const { x: bx, y: byY, z: bz } = by;
  const shifted: Map<IAutoMovieVector3, IAutoMovieVector3> = new Map();
  const shift = (point: IAutoMovieVector3): IAutoMovieVector3 => {
    let moved: IAutoMovieVector3 | undefined = shifted.get(point);
    if (moved === undefined) {
      moved = { x: point.x - bx, y: point.y - byY, z: point.z - bz };
      shifted.set(point, moved);
    }
    return moved;
  };
  const vertices: IAutoMovieVector3[] = source.vertices.map(shift);
  const hull: IAutoMoviePhysicalHullFaces.IHull = {
    faces: source.faces.map((face): IAutoMoviePhysicalHullFaces.IFace => {
      const { x, y, z } = face.normal;
      const loop: IAutoMovieVector3[] = face.loop.map(shift);
      // A world plane's rounded offset can lose the entire local depth.
      // Anchor it again on a translated corner.
      const anchor: IAutoMovieVector3 = loop[0]!;
      return {
        normal: { x, y, z },
        offset: x * anchor.x + y * anchor.y + z * anchor.z,
        loop,
      };
    }),
    vertices,
    centre: {
      x: source.centre.x - bx,
      y: source.centre.y - byY,
      z: source.centre.z - bz,
    },
    radius: source.radius,
    depth: source.depth,
    buried: source.buried,
    tolerance: source.tolerance,
  };
  installPhysicalHullTables(hull);
  return hull;
}
