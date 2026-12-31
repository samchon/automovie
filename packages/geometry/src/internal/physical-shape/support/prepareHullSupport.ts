import type { IAutoMovieMeshQueryHierarchy, IAutoMovieVector3 } from "@automovie/interface";

import { buildMeshQueryHierarchy } from "../../mesh-query-hierarchy/buildMeshQueryHierarchy";

type Corner = IAutoMovieMeshQueryHierarchy.IEntry & { index: number };
type Node = IAutoMovieMeshQueryHierarchy<Corner>;

/**
 * Find the first extreme corner in input order. A median box bounds every
 * descendant dot product by selecting its far coordinate along each axis.
 * The bound uses the same operation order as the leaves. Strict comparison
 * keeps equal-score candidates eligible regardless of traversal history.
 *
 * The last result only seeds the lower bound. This works for unsorted point
 * clouds, coplanar ties and hulls whose input points include interior points.
 * A one-shot query or one leaf of the shared hierarchy needs no tree.
 */
export function prepareHullSupport(points: readonly IAutoMovieVector3[]) {
  let root: Node | undefined;
  let previous: number | undefined;
  return (x: number, y: number, z: number, score: (index: number) => number): number => {
    // buildMeshQueryHierarchy keeps up to twelve entries in a single leaf.
    if (previous === undefined || points.length <= 12) {
      let id = 0;
      let best = -Infinity;
      for (let i = 0; i < points.length; ++i) {
        const value = score(i);
        if (value > best) {
          id = i;
          best = value;
        }
      }
      previous = id;
      return id;
    }
    root ??= buildMeshQueryHierarchy(points.map((point, index) => {
      const centre = [point.x, point.y, point.z];
      return { index, low: centre, high: centre, centre };
    }));
    const seed = previous;
    let winner = seed;
    let best = score(seed);
    visit(root);
    previous = winner;
    return winner;

    function upper(node: Node): number {
      return (x < 0 ? node.low : node.high)[0]! * x +
        (y < 0 ? node.low : node.high)[1]! * y +
        (z < 0 ? node.low : node.high)[2]! * z;
    }
    function visit(node: Node): void {
      if (node.type === "leaf") {
        for (const { index } of node.triangles) {
          if (index === seed) continue;
          const value = score(index);
          if (value > best || (value === best && index < winner)) {
            best = value;
            winner = index;
          }
        }
        return;
      }
      const left = upper(node.left);
      const right = upper(node.right);
      if (left >= right) {
        if (left >= best) visit(node.left);
        if (right >= best) visit(node.right);
      } else {
        if (right >= best) visit(node.right);
        if (left >= best) visit(node.left);
      }
    }
  };
}
