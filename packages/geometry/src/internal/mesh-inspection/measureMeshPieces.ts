import type { IAutoMovieMesh, IAutoMovieMeshPiece } from "@automovie/interface";

import { createDisjointSet } from "../disjoint-set/createDisjointSet";
import { findDisjointSet } from "../disjoint-set/findDisjointSet";
import { joinDisjointSet } from "../disjoint-set/joinDisjointSet";
import type { IWeldMeshCornersResult } from "../mesh-topology/IWeldMeshCornersResult";
import { createMeshEdgeKey } from "../mesh-topology/physicalMeshPartition/createMeshEdgeKey";
import { weldMeshCorners } from "../mesh-topology/weldMeshCorners";
import type { IMeshPieceEdge } from "./IMeshPieceEdge";
import type { IPieceTally } from "./IPieceTally";
import type { IVertexTally } from "./IVertexTally";
import { measureMeshPieceBoundaryCycles } from "./measureMeshPieceBoundaryCycles";
import { summarize } from "./summarize";

export function measureMeshPieces(
  mesh: IAutoMovieMesh,
  includeBoundaryCycles: boolean = false,
  welded?: IWeldMeshCornersResult | "exact-position",
): IAutoMovieMeshPiece[] {
  const { indices, corners, identities }: IWeldMeshCornersResult =
    typeof welded === "object"
      ? welded
      : weldMeshCorners(mesh, "mesh topology", welded);
  const triangles: number = indices.length / 3;
  function live(triangle: number): boolean {
    return corners[triangle * 3]! >= 0;
  }

  // Every undirected edge with the triangles that use it, in ordinal order.
  const edgeKey: (from: number, to: number) => number | string =
    createMeshEdgeKey(identities);
  const edges: Map<number | string, IMeshPieceEdge> = new Map();
  for (let triangle: number = 0; triangle < triangles; ++triangle) {
    if (!live(triangle)) continue;
    for (let corner: number = 0; corner < 3; ++corner) {
      const from: number = corners[triangle * 3 + corner]!;
      const to: number = corners[triangle * 3 + ((corner + 1) % 3)]!;
      const low: number = Math.min(from, to);
      const high: number = Math.max(from, to);
      const key: number | string = edgeKey(low, high);
      let edge: IMeshPieceEdge | undefined = edges.get(key);
      if (edge === undefined) {
        edge = { low, high, uses: [], forward: [] };
        edges.set(key, edge);
      }
      edge.uses.push(triangle);
      edge.forward.push(from === low);
    }
  }

  // Triangles joined through an edge are one piece. Corner slots, three per
  // triangle, joined through an edge at their vertex are one fan of it.
  const piece: number[] = createDisjointSet(triangles);
  const fan: number[] = createDisjointSet(triangles * 3);
  function slot(triangle: number, vertex: number): number {
    for (let corner: number = 0; corner < 3; ++corner)
      if (corners[triangle * 3 + corner] === vertex)
        return triangle * 3 + corner;
    throw new Error("A mesh piece edge must name its triangle's corners.");
  }
  for (const edge of edges.values())
    for (let use: number = 1; use < edge.uses.length; ++use) {
      const before: number = edge.uses[use - 1]!;
      const after: number = edge.uses[use]!;
      joinDisjointSet(piece, before, after);
      joinDisjointSet(fan, slot(before, edge.low), slot(after, edge.low));
      joinDisjointSet(fan, slot(before, edge.high), slot(after, edge.high));
    }

  // Pieces in first-triangle order, each with its vertices numbered locally.
  const order: Map<number, number> = new Map();
  const pieces: IPieceTally[] = [];
  for (let triangle: number = 0; triangle < triangles; ++triangle) {
    if (!live(triangle)) continue;
    const root: number = findDisjointSet(piece, triangle);
    let at: number | undefined = order.get(root);
    if (at === undefined) {
      at = pieces.length;
      order.set(root, at);
      pieces.push({
        firstTriangle: triangle,
        triangles: [],
        vertices: new Map(),
        edges: [],
        fanless: false,
      });
    }
    const tally: IPieceTally = pieces[at]!;
    tally.triangles.push(triangle);
    for (let corner: number = 0; corner < 3; ++corner) {
      const vertex: number = corners[triangle * 3 + corner]!;
      const root: number = findDisjointSet(fan, triangle * 3 + corner);
      const seen: IVertexTally | undefined = tally.vertices.get(vertex);
      if (seen === undefined)
        tally.vertices.set(vertex, { local: tally.vertices.size, fan: root });
      else if (seen.fan !== root) tally.fanless = true;
    }
  }
  for (const edge of edges.values())
    pieces[order.get(findDisjointSet(piece, edge.uses[0]!))!]!.edges.push(edge);
  if (includeBoundaryCycles !== true) return pieces.map(summarize);
  return pieces.map((tally: IPieceTally): IAutoMovieMeshPiece => {
    const summary: IAutoMovieMeshPiece = summarize(tally);
    return {
      ...summary,
      boundaryCycles:
        summary.manifold && summary.consistentlyWound
          ? measureMeshPieceBoundaryCycles(
              tally.edges,
              (triangle: number, vertex: number): number =>
                indices[slot(triangle, vertex)]!,
            )
          : null,
    };
  });
}
