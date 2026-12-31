import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { installPhysicalHullTables } from "../convex-hull/physical-hull/installPhysicalHullTables";

/**
 * Uniformly scale convex hull points and face descriptors by a positive finite `factor`,
 * preserving face order, outward unit normals and vertex membership while scaling offsets,
 * face loops and tolerance proportionally.
 */
export function scalePartHull(
  points: readonly IAutoMovieVector3[],
  source: IAutoMoviePhysicalHullFaces.IHull | undefined,
  factor: number,
): {
  readonly points: IAutoMovieVector3[];
  readonly hull?: IAutoMoviePhysicalHullFaces.IHull;
} {
  const scaleVec = (v: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: v.x * factor,
    y: v.y * factor,
    z: v.z * factor,
  });
  const scaledPoints: IAutoMovieVector3[] = points.map(scaleVec);
  if (!source) return { points: scaledPoints };

  /** The scaled point of each corner, so that a loop names the points themselves. */
  const scaled: Map<IAutoMovieVector3, IAutoMovieVector3> = new Map();
  for (const [i, point] of points.entries())
    if (!scaled.has(point)) scaled.set(point, scaledPoints[i]!);
  let places: Map<string, IAutoMovieVector3> | undefined;
  const corner = (v: IAutoMovieVector3): IAutoMovieVector3 => {
    const known: IAutoMovieVector3 | undefined = scaled.get(v);
    if (known) return known;
    // A stored hull has its own record of a corner in each loop.
    if (!places) {
      places = new Map();
      for (const [i, { x, y, z }] of points.entries()) {
        const key: string = `${x},${y},${z}`;
        if (!places.has(key)) places.set(key, scaledPoints[i]!);
      }
    }
    const point: IAutoMovieVector3 = places.get(`${v.x},${v.y},${v.z}`) ?? scaleVec(v);
    scaled.set(v, point);
    return point;
  };
  const faces: IAutoMoviePhysicalHullFaces.IFace[] = source.faces.map(
    (
      face: IAutoMoviePhysicalHullFaces.IFace,
    ): IAutoMoviePhysicalHullFaces.IFace => ({
      normal: face.normal,
      offset: face.offset * factor,
      loop: face.loop.map(corner),
    }),
  );
  // The source may know the centre by symmetry. Averaging the rounded vertices again
  // loses that centre and repeats the search for the deepest interior point.
  const hull: IAutoMoviePhysicalHullFaces.IHull = {
    faces,
    vertices: source.vertices.map(corner),
    centre: scaleVec(source.centre),
    radius: source.radius * factor,
    depth: source.depth * factor,
    buried: source.buried * factor,
    tolerance: source.tolerance * factor,
  };
  installPhysicalHullTables(hull);
  return { points: scaledPoints, hull };
}
