import type { ICageDart } from "./ICageDart";
import type { ICageLinks } from "./ICageLinks";

/**
 * Write where infinite Catmull-Clark subdivision carries every vertex.
 *
 * A held vertex, a vertex of three or more sharp edges and a vertex without
 * faces stay in place. A vertex of two sharp edges follows the cubic B-spline
 * of its crease. Every other vertex follows the surface.
 *
 * @param centers Work array of three numbers per face.
 * @reference [Halstead, Kass and DeRose, "Efficient, Fair Interpolation using Catmull-Clark Surfaces"](https://doi.org/10.1145/166117.166121)
 *   for the limit of a smooth vertex of any valence.
 */
export function writeCageLimits(
  links: ICageLinks,
  held: ReadonlySet<number>,
  points: Float64Array,
  centers: Float64Array,
  out: Float64Array,
): void {
  const { quads } = links;
  for (let at: number = 0, c: number = 0; at < quads.length; at += 4, c += 3) {
    const ia: number = 3 * quads[at]!;
    const ib: number = 3 * quads[at + 1]!;
    const ic: number = 3 * quads[at + 2]!;
    const id: number = 3 * quads[at + 3]!;
    for (let axis: number = 0; axis < 3; ++axis)
      centers[c + axis] =
        0.25 *
        (points[ia + axis]! +
          points[ib + axis]! +
          points[ic + axis]! +
          points[id + axis]!);
  }
  for (let v: number = 0; v < links.faces.length; ++v) {
    const v3: number = 3 * v;
    const faces: readonly number[] = links.faces[v]!;
    const neighbors: readonly number[] = links.neighbors[v]!;
    const creased: readonly number[] = links.creased[v]!;
    const dart: ICageDart | undefined = links.darts.get(v);
    if (
      held.has(v) ||
      creased.length >= 3 ||
      faces.length === 0 ||
      (creased.length === 1 && dart === undefined)
    ) {
      out[v3] = points[v3]!;
      out[v3 + 1] = points[v3 + 1]!;
      out[v3 + 2] = points[v3 + 2]!;
      continue;
    }
    if (creased.length === 2) {
      const e0: number = 3 * creased[0]!;
      const e1: number = 3 * creased[1]!;
      for (let axis: number = 0; axis < 3; ++axis)
        out[v3 + axis] =
          (points[e0 + axis]! + 4 * points[v3 + axis]! + points[e1 + axis]!) / 6;
      continue;
    }
    if (dart !== undefined) {
      for (let axis: number = 0; axis < 3; ++axis) {
        let sum: number = dart.center * points[v3 + axis]!;
        for (let k: number = 0; k < neighbors.length; ++k)
          sum += dart.neighbors[k]! * points[3 * neighbors[k]! + axis]!;
        for (let k: number = 0; k < faces.length; ++k)
          sum += dart.faces[k]! * centers[3 * faces[k]! + axis]!;
        out[v3 + axis] = sum;
      }
      continue;
    }
    // L(v) = ((n^2 - n) v + 2 sum(e_i) + 4 sum(f_i)) / (n (n + 5)).
    const n: number = faces.length;
    const inverse: number = 1 / (n * (n + 5));
    for (let axis: number = 0; axis < 3; ++axis) {
      let edgeSum: number = 0;
      for (let k: number = 0; k < neighbors.length; ++k)
        edgeSum += points[3 * neighbors[k]! + axis]!;
      let faceSum: number = 0;
      for (let k: number = 0; k < n; ++k)
        faceSum += centers[3 * faces[k]! + axis]!;
      out[v3 + axis] =
        (n * (n - 1) * points[v3 + axis]! + 2 * edgeSum + 4 * faceSum) * inverse;
    }
  }
}
