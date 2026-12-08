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
  const planes: number[] = new Array<number>(4 * hull.faces.length).fill(0);
  const starts: number[] = new Array<number>(hull.faces.length + 1).fill(0);
  const total: number = hull.faces.reduce(
    (sum: number, face: IAutoMoviePhysicalHullFaces.IFace): number =>
      sum + face.loop.length,
    0,
  );
  const edges: number[] = new Array<number>(physicalHullFlatEdgeStride * total).fill(
    0,
  );
  let e: number = 0;
  hull.faces.forEach(
    (face: IAutoMoviePhysicalHullFaces.IFace, f: number): void => {
      const n: IAutoMovieVector3 = face.normal;
      planes[4 * f] = n.x;
      planes[4 * f + 1] = n.y;
      planes[4 * f + 2] = n.z;
      planes[4 * f + 3] = face.offset;
      starts[f] = e;
      face.loop.forEach((from: IAutoMovieVector3, i: number): void => {
        const to: IAutoMovieVector3 = face.loop[(i + 1) % face.loop.length]!;
        const ex: number = to.x - from.x;
        const ey: number = to.y - from.y;
        const ez: number = to.z - from.z;
        const mx: number = n.y * ez - n.z * ey;
        const my: number = n.z * ex - n.x * ez;
        const mz: number = n.x * ey - n.y * ex;
        const o: number = physicalHullFlatEdgeStride * e;
        edges[o] = from.x;
        edges[o + 1] = from.y;
        edges[o + 2] = from.z;
        edges[o + 3] = ex;
        edges[o + 4] = ey;
        edges[o + 5] = ez;
        edges[o + 6] = ex * ex + ey * ey + ez * ez;
        edges[o + 7] = mx;
        edges[o + 8] = my;
        edges[o + 9] = mz;
        edges[o + 10] = mx * from.x + my * from.y + mz * from.z;
        e++;
      });
    },
  );
  starts[hull.faces.length] = e;
  return { planes, starts, edges };
}
