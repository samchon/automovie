import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { physicalHullEdges } from "./physicalHullEdges";
import { physicalHullFlat } from "./physicalHullFlat";

/**
 * Reduce a hull's vertices, bounding sphere and face distances.
 *
 * Both producers use the same reduction order.
 */
export function summarizePhysicalHullFaces(
  points: readonly IAutoMovieVector3[],
  faces: IAutoMoviePhysicalHullFaces.IFace[],
  used: readonly boolean[],
  tolerance: number,
): IAutoMoviePhysicalHullFaces.IHull {
  const vertices: IAutoMovieVector3[] = points.filter(
    (_: IAutoMovieVector3, index: number): boolean => used[index]!,
  );
  const centre: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const share: number = 1 / vertices.length;
  for (const vertex of vertices) {
    // Preserve scale's three reads/products before the original ordered sums.
    const x: number = vertex.x * share;
    const y: number = vertex.y * share;
    const z: number = vertex.z * share;
    centre.x += x;
    centre.y += y;
    centre.z += z;
  }
  let radius: number = 0;
  for (const vertex of vertices)
    radius = Math.max(radius, AutoMovieEngineVector3.distance(vertex, centre));
  let depth: number = faces.length ? Infinity : 0;
  for (const face of faces)
    depth = Math.min(
      depth,
      face.offset - AutoMovieEngineVector3.dot(face.normal, centre),
    );
  let buried: number = 0;
  if (faces.length)
    for (const p of points) {
      let outermost: number = -Infinity;
      for (const face of faces)
        outermost = Math.max(
          outermost,
          AutoMovieEngineVector3.dot(face.normal, p) - face.offset,
        );
      buried = Math.max(buried, -outermost);
    }
  return {
    faces,
    vertices,
    centre,
    radius,
    depth,
    buried,
    tolerance,
    flat: physicalHullFlat({ faces }),
    edges: physicalHullEdges({ faces }),
  };
}
