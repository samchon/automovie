import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { physicalHullEdges } from "./physicalHullEdges";
import { physicalHullFlat } from "./physicalHullFlat";

/**
 * Translate a built convex hull by `-by` in O(V + F), preserving exact face
 * order, normals, radii, depth, buried depth and tolerance while computing the
 * shifted flat plane/edge tables once.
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
  for (let f: number = 0; f < faceCount; ++f) {
    const face: IAutoMoviePhysicalHullFaces.IFace = srcFaces[f]!;
    const n: IAutoMovieVector3 = face.normal;
    const srcLoop: readonly IAutoMovieVector3[] = face.loop;
    const loopLen: number = srcLoop.length;
    const loop: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(loopLen);
    for (let i: number = 0; i < loopLen; ++i) {
      const p: IAutoMovieVector3 = srcLoop[i]!;
      loop[i] = { x: p.x - bx, y: p.y - byY, z: p.z - bz };
    }
    faces[f] = {
      normal: { x: n.x, y: n.y, z: n.z },
      offset: face.offset - (n.x * bx + n.y * byY + n.z * bz),
      loop,
    };
  }
  const srcVertices: readonly IAutoMovieVector3[] = source.vertices;
  const vertexCount: number = srcVertices.length;
  const vertices: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
    vertexCount,
  );
  for (let i: number = 0; i < vertexCount; ++i) {
    const v: IAutoMovieVector3 = srcVertices[i]!;
    vertices[i] = { x: v.x - bx, y: v.y - byY, z: v.z - bz };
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
    flat: physicalHullFlat({ faces }),
    edges: physicalHullEdges({ faces }),
  };
}
