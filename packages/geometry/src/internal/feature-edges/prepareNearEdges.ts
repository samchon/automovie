import type {
  IAutoMovieMeasureFeatureEdges,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";

/**
 * Prepare to find the edges whose boxes come within `reach` of the box of a triangle.
 *
 * It leaves out no edge within `reach` and gives some that are farther, so that whoever
 * measures the distances need not measure those to all edges.
 *
 * @returns A reader of the numbers of such edges, in no particular order.
 */
export function prepareNearEdges(
  edges: readonly Pick<IAutoMovieMeasureFeatureEdges.IEdge, "a" | "b">[],
  reach: number,
): (triangle: readonly IAutoMovieVector3[]) => number[] {
  const edgeCount: number = edges.length;
  if (edgeCount === 0) return (): number[] => [];
  // An edge is a triangle whose last two corners are one.
  const coords: Float64Array = new Float64Array(edgeCount * 6);
  const tris: Int32Array = new Int32Array(edgeCount * 3);
  for (let i: number = 0; i < edgeCount; ++i) {
    const { a, b } = edges[i]!;
    const p: number = 6 * i;
    coords[p] = a.x;
    coords[p + 1] = a.y;
    coords[p + 2] = a.z;
    coords[p + 3] = b.x;
    coords[p + 4] = b.y;
    coords[p + 5] = b.z;
    const t: number = 3 * i;
    tris[t] = 2 * i;
    tris[t + 1] = 2 * i + 1;
    tris[t + 2] = 2 * i + 1;
  }
  const tree: IRayHierarchy = buildRayHierarchy(coords, tris);
  const { box, leftChild, rightChild, first, span, order } = tree;
  // The rounding of the sums below must not lose an edge that lies just at the reach.
  let maxCoord: number = reach;
  for (let i: number = 0; i < 6; ++i) {
    const a: number = Math.abs(box[i]!);
    if (a > maxCoord) maxCoord = a;
  }
  const grown: number = reach + weldDistance(maxCoord);
  let open: Int32Array = new Int32Array(64);
  return (triangle: readonly IAutoMovieVector3[]): number[] => {
    let lowX: number = Infinity;
    let lowY: number = Infinity;
    let lowZ: number = Infinity;
    let highX: number = -Infinity;
    let highY: number = -Infinity;
    let highZ: number = -Infinity;
    for (let i: number = 0; i < triangle.length; ++i) {
      const p: IAutoMovieVector3 = triangle[i]!;
      const lx: number = p.x - grown;
      const hx: number = p.x + grown;
      const ly: number = p.y - grown;
      const hy: number = p.y + grown;
      const lz: number = p.z - grown;
      const hz: number = p.z + grown;
      if (lx < lowX) lowX = lx;
      if (hx > highX) highX = hx;
      if (ly < lowY) lowY = ly;
      if (hy > highY) highY = hy;
      if (lz < lowZ) lowZ = lz;
      if (hz > highZ) highZ = hz;
    }
    const found: number[] = [];
    let top: number = 1;
    open[0] = 0;
    while (top !== 0) {
      const node: number = open[--top]!;
      const b: number = 6 * node;
      if (
        box[b]! > highX ||
        box[b + 3]! < lowX ||
        box[b + 1]! > highY ||
        box[b + 4]! < lowY ||
        box[b + 2]! > highZ ||
        box[b + 5]! < lowZ
      ) {
        continue;
      }
      const left: number = leftChild[node]!;
      if (left < 0) {
        const start: number = first[node]!;
        const end: number = start + span[node]!;
        for (let at: number = start; at < end; ++at) found.push(order[at]!);
      } else {
        if (top + 2 > open.length) {
          const grownStack: Int32Array = new Int32Array(open.length * 2);
          grownStack.set(open);
          open = grownStack;
        }
        open[top++] = rightChild[node]!;
        open[top++] = left;
      }
    }
    return found;
  };
}
