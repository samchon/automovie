import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { physicalHullEdges } from "./physicalHullEdges";
import { physicalHullFlat } from "./physicalHullFlat";
import { physicalHullFlatEdgeStride } from "./physicalHullFlatEdgeStride";

/**
 * Translate a built convex hull by `-by` in O(V + F), preserving exact face
 * order, normals, radii, depth, buried depth and tolerance while shifting
 * existing flat plane/edge tables. The bounds reader packs its own coordinates.
 */
export function shiftPhysicalHullFaces(
  source: IAutoMoviePhysicalHullFaces.IHull,
  by: IAutoMovieVector3,
): IAutoMoviePhysicalHullFaces.IHull {
  const bx: number = by.x;
  const byY: number = by.y;
  const bz: number = by.z;
  const srcFaces: readonly IAutoMoviePhysicalHullFaces.IFace[] = source.faces;
  const faceCount: number = srcFaces.length;
  const faces: IAutoMoviePhysicalHullFaces.IFace[] =
    new Array<IAutoMoviePhysicalHullFaces.IFace>(faceCount);
  const shiftedBySource: Map<IAutoMovieVector3, IAutoMovieVector3> = new Map();
  const srcVertices: readonly IAutoMovieVector3[] = source.vertices;
  const vertexCount: number = srcVertices.length;
  const vertices: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
    vertexCount,
  );
  function shift(point: IAutoMovieVector3): IAutoMovieVector3 {
    const prior: IAutoMovieVector3 | undefined = shiftedBySource.get(point);
    if (prior !== undefined) return prior;
    const shifted: IAutoMovieVector3 = { x: point.x - bx, y: point.y - byY, z: point.z - bz };
    shiftedBySource.set(point, shifted);
    return shifted;
  }
  for (let i: number = 0; i < vertexCount; ++i)
    vertices[i] = shift(srcVertices[i]!);
  for (let f: number = 0; f < faceCount; ++f) {
    const face: IAutoMoviePhysicalHullFaces.IFace = srcFaces[f]!;
    const n: IAutoMovieVector3 = face.normal;
    const srcLoop: readonly IAutoMovieVector3[] = face.loop;
    const loopLen: number = srcLoop.length;
    const loop: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(loopLen);
    for (let i: number = 0; i < loopLen; ++i) loop[i] = shift(srcLoop[i]!);
    // A world plane's rounded offset can lose the entire local depth.
    // Anchor it again on a translated corner before packing both views.
    const anchor = loop[0]!;
    faces[f] = {
      normal: { x: n.x, y: n.y, z: n.z },
      offset: n.x * anchor.x + n.y * anchor.y + n.z * anchor.z,
      loop,
    };
  }
  let flat: IAutoMoviePhysicalHullFaces.IFlat;
  const { flat: sourceFlat, edges: sourceEdges } = source;
  if (sourceFlat !== undefined) {
    const planes: number[] = new Array<number>(4 * faceCount);
    const starts: number[] = sourceFlat.starts.slice();
    const srcEdges: readonly number[] = sourceFlat.edges;
    const edgesFlat: number[] = new Array<number>(srcEdges.length);
    // Translation preserves the edge direction, squared length and inward
    // normal. The translated loop already supplies the new starting point.
    for (let f: number = 0; f < faceCount; ++f) {
      const { normal, offset, loop } = faces[f]!;
      const plane: number = 4 * f;
      planes[plane] = normal.x;
      planes[plane + 1] = normal.y;
      planes[plane + 2] = normal.z;
      planes[plane + 3] = offset;
      for (let i: number = 0; i < loop.length; ++i) {
        const o: number = physicalHullFlatEdgeStride * (starts[f]! + i);
        const { x, y, z } = loop[i]!;
        const mx: number = srcEdges[o + 7]!;
        const my: number = srcEdges[o + 8]!;
        const mz: number = srcEdges[o + 9]!;
        edgesFlat[o] = x;
        edgesFlat[o + 1] = y;
        edgesFlat[o + 2] = z;
        edgesFlat[o + 3] = srcEdges[o + 3]!;
        edgesFlat[o + 4] = srcEdges[o + 4]!;
        edgesFlat[o + 5] = srcEdges[o + 5]!;
        edgesFlat[o + 6] = srcEdges[o + 6]!;
        edgesFlat[o + 7] = mx;
        edgesFlat[o + 8] = my;
        edgesFlat[o + 9] = mz;
        edgesFlat[o + 10] = mx * x + my * y + mz * z;
      }
    }
    flat = { planes, starts, edges: edgesFlat };
  } else {
    flat = physicalHullFlat({ faces });
  }
  return {
    faces,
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
    flat,
    edges:
      sourceEdges !== undefined
        ? sourceEdges.map(
            ([a, b]): [IAutoMovieVector3, IAutoMovieVector3] => [
              shift(a), shift(b),
            ],
          )
        : physicalHullEdges({ faces }),
  };
}
