import type { IAutoMovieMeshPiece } from "@automovie/interface";

import { createDisjointSet } from "../disjoint-set/createDisjointSet";
import { findDisjointSet } from "../disjoint-set/findDisjointSet";
import { joinDisjointSet } from "../disjoint-set/joinDisjointSet";
import type { IPieceTally } from "./IPieceTally";
import { orientableOf } from "./orientableOf";

/*
 * The record of one gathered piece.
 */
export function summarize(tally: IPieceTally): IAutoMovieMeshPiece {
  // Boundary loops are the components of the edges one triangle uses.
  const loops: number[] = createDisjointSet(tally.vertices.size);
  const rims: Set<number> = new Set();
  let manifold: boolean = !tally.fanless;
  let consistentlyWound: boolean = true;
  for (const edge of tally.edges) {
    if (edge.uses.length > 2) manifold = false;
    if (
      edge.uses.length > 1 &&
      edge.forward.filter(Boolean).length * 2 !== edge.uses.length
    )
      consistentlyWound = false;
    if (edge.uses.length !== 1) continue;
    const low: number = tally.vertices.get(edge.low)!.local;
    const high: number = tally.vertices.get(edge.high)!.local;
    joinDisjointSet(loops, low, high);
    rims.add(low).add(high);
  }
  const boundaryLoops: number = new Set(
    [...rims].map((vertex: number): number => findDisjointSet(loops, vertex)),
  ).size;
  const euler: number =
    tally.vertices.size - tally.edges.length + tally.triangles.length;
  const orientable: boolean | null = manifold ? orientableOf(tally) : null;
  return {
    firstTriangle: tally.firstTriangle,
    vertices: tally.vertices.size,
    edges: tally.edges.length,
    faces: tally.triangles.length,
    boundaryLoops,
    euler,
    manifold,
    orientable,
    consistentlyWound,
    genus: orientable === true ? (2 - euler - boundaryLoops) / 2 : null,
  };
}
