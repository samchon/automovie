import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { physicalHullFlatEdgeStride } from "./physicalHullFlatEdgeStride";

/**
 * Flatten a hull's planes and edges into arrays.
 *
 * Per face: normal and offset. Per edge, in loop order: start, vector, squared
 * length, inward direction (normal × edge) and that direction's product with
 * the start. `starts` bounds each face's edges.
 */
export function physicalHullFlat(
  hull: Pick<IAutoMoviePhysicalHullFaces.IHull, "faces">,
): IAutoMoviePhysicalHullFaces.IFlat {
  const faces: readonly IAutoMoviePhysicalHullFaces.IFace[] = hull.faces;
  const faceCount: number = faces.length;
  const planes: number[] = new Array<number>(4 * faceCount);
  const starts: number[] = new Array<number>(faceCount + 1);
  let total: number = 0;
  for (let f: number = 0; f < faceCount; ++f) total += faces[f]!.loop.length;
  const edges: number[] = new Array<number>(physicalHullFlatEdgeStride * total);
  let e: number = 0;
  for (let f: number = 0; f < faceCount; ++f) {
    const face: IAutoMoviePhysicalHullFaces.IFace = faces[f]!;
    const n: IAutoMovieVector3 = face.normal;
    const nx: number = n.x;
    const ny: number = n.y;
    const nz: number = n.z;
    const pi: number = 4 * f;
    planes[pi] = nx;
    planes[pi + 1] = ny;
    planes[pi + 2] = nz;
    planes[pi + 3] = face.offset;
    starts[f] = e;
    const loop: readonly IAutoMovieVector3[] = face.loop;
    const loopLen: number = loop.length;
    for (let i: number = 0; i < loopLen; ++i) {
      const from: IAutoMovieVector3 = loop[i]!;
      const to: IAutoMovieVector3 = loop[i + 1 < loopLen ? i + 1 : 0]!;
      const fx: number = from.x;
      const fy: number = from.y;
      const fz: number = from.z;
      const ex: number = to.x - fx;
      const ey: number = to.y - fy;
      const ez: number = to.z - fz;
      const mx: number = ny * ez - nz * ey;
      const my: number = nz * ex - nx * ez;
      const mz: number = nx * ey - ny * ex;
      const o: number = physicalHullFlatEdgeStride * e;
      edges[o] = fx;
      edges[o + 1] = fy;
      edges[o + 2] = fz;
      edges[o + 3] = ex;
      edges[o + 4] = ey;
      edges[o + 5] = ez;
      edges[o + 6] = ex * ex + ey * ey + ez * ez;
      edges[o + 7] = mx;
      edges[o + 8] = my;
      edges[o + 9] = mz;
      edges[o + 10] = mx * fx + my * fy + mz * fz;
      ++e;
    }
  }
  starts[faceCount] = e;
  return { planes, starts, edges };
}
