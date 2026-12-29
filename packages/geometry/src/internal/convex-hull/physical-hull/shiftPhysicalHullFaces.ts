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
  for (let i: number = 0; i < vertexCount; ++i) {
    const v: IAutoMovieVector3 = srcVertices[i]!;
    const vx: number = v.x - bx;
    const vy: number = v.y - byY;
    const vz: number = v.z - bz;
    const shifted: IAutoMovieVector3 = { x: vx, y: vy, z: vz };
    vertices[i] = shifted;
    shiftedBySource.set(v, shifted);
  }
  for (let f: number = 0; f < faceCount; ++f) {
    const face: IAutoMoviePhysicalHullFaces.IFace = srcFaces[f]!;
    const n: IAutoMovieVector3 = face.normal;
    const srcLoop: readonly IAutoMovieVector3[] = face.loop;
    const loopLen: number = srcLoop.length;
    const loop: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(loopLen);
    for (let i: number = 0; i < loopLen; ++i) {
      const p: IAutoMovieVector3 = srcLoop[i]!;
      loop[i] = shiftedBySource.get(p) ?? {
        x: p.x - bx,
        y: p.y - byY,
        z: p.z - bz,
      };
    }
    faces[f] = {
      normal: { x: n.x, y: n.y, z: n.z },
      offset: face.offset - (n.x * bx + n.y * byY + n.z * bz),
      loop,
    };
  }
  let flat: IAutoMoviePhysicalHullFaces.IFlat;
  const { flat: sourceFlat, edges: sourceEdges } = source;
  if (sourceFlat !== undefined) {
    const srcPlanes: readonly number[] = sourceFlat.planes;
    const planes: number[] = new Array<number>(srcPlanes.length);
    for (let p: number = 0; p < srcPlanes.length; p += 4) {
      const nx: number = srcPlanes[p]!;
      const ny: number = srcPlanes[p + 1]!;
      const nz: number = srcPlanes[p + 2]!;
      planes[p] = nx;
      planes[p + 1] = ny;
      planes[p + 2] = nz;
      planes[p + 3] = srcPlanes[p + 3]! - (nx * bx + ny * byY + nz * bz);
    }
    const srcEdges: readonly number[] = sourceFlat.edges;
    const edgesFlat: number[] = new Array<number>(srcEdges.length);
    for (
      let o: number = 0;
      o < srcEdges.length;
      o += physicalHullFlatEdgeStride
    ) {
      const fx: number = srcEdges[o]! - bx;
      const fy: number = srcEdges[o + 1]! - byY;
      const fz: number = srcEdges[o + 2]! - bz;
      const mx: number = srcEdges[o + 7]!;
      const my: number = srcEdges[o + 8]!;
      const mz: number = srcEdges[o + 9]!;
      edgesFlat[o] = fx;
      edgesFlat[o + 1] = fy;
      edgesFlat[o + 2] = fz;
      edgesFlat[o + 3] = srcEdges[o + 3]!;
      edgesFlat[o + 4] = srcEdges[o + 4]!;
      edgesFlat[o + 5] = srcEdges[o + 5]!;
      edgesFlat[o + 6] = srcEdges[o + 6]!;
      edgesFlat[o + 7] = mx;
      edgesFlat[o + 8] = my;
      edgesFlat[o + 9] = mz;
      edgesFlat[o + 10] = mx * fx + my * fy + mz * fz;
    }
    flat = {
      planes,
      starts: sourceFlat.starts.slice(),
      edges: edgesFlat,
    };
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
              shiftedBySource.get(a) ?? { x: a.x - bx, y: a.y - byY, z: a.z - bz },
              shiftedBySource.get(b) ?? { x: b.x - bx, y: b.y - byY, z: b.z - bz },
            ],
          )
        : physicalHullEdges({ faces }),
  };
}
