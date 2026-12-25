import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IMorphPartition } from "./IMorphPartition";
import { movesVertex } from "./movesVertex";

const { createDisjointSet, findDisjointSet, joinDisjointSet } = AutoMovieGeometryDisjointSetOperations;

/**
 * Group the triangles of a mesh so that each piece stores only its own targets.
 *
 * Two targets that change one vertex, or two vertices of one triangle, share a
 * region. Regions are numbered by their first target. Contact divides every
 * piece into the triangles it may move and the others, and joins no regions.
 */
export function partitionMorphs(
  mesh: Pick<IAutoMovieMesh, "contact">,
  vertexCount: number,
  indices: ArrayLike<number>,
  targets: readonly IAutoMovieMeshMorphTarget[],
): IMorphPartition {
  const parent: number[] = createDisjointSet(targets.length);
  const owner: Int32Array = new Int32Array(vertexCount).fill(-1);
  for (const [t, target] of targets.entries()) {
    const listed: ArrayLike<number> | null = target.indices ?? null;
    const count: number = listed?.length ?? vertexCount;
    for (let k: number = 0; k < count; ++k) {
      if (!movesVertex(target.positions, k) && !movesVertex(target.normals, k))
        continue;
      const v: number = listed === null ? k : listed[k]!;
      if (owner[v] === -1) owner[v] = t;
      else joinDisjointSet(parent, owner[v]!, t);
    }
  }
  const triangles: number = indices.length / 3;
  for (let f: number = 0; f < triangles; ++f) {
    let first: number = -1;
    for (let k: number = 0; k < 3; ++k) {
      const t: number = owner[indices[3 * f + k]!]!;
      if (t === -1) continue;
      if (first === -1) first = t;
      else joinDisjointSet(parent, first, t);
    }
  }

  const regions: number[][] = [];
  const regionOfRoot: Map<number, number> = new Map();
  const pieceOfTarget: number[] = targets.map((_, t): number => {
    const root: number = findDisjointSet(parent, t);
    const region: number = regionOfRoot.get(root) ?? regions.length;
    if (region === regions.length) {
      regionOfRoot.set(root, region);
      regions.push([]);
    }
    regions[region]!.push(t);
    return region + 1;
  });

  const active: Set<number> = new Set(
    mesh.contact?.pairs.flat().filter((region): boolean => region >= 0),
  );
  const touching: ArrayLike<number> | undefined = active.size
    ? mesh.contact?.vertexRegions
    : undefined;
  const offset: number = regions.length + 1;
  const pieces: number = touching ? 2 * offset : offset;
  const pieceOfTriangle: Int32Array = new Int32Array(triangles);
  const start: Int32Array = new Int32Array(pieces + 1);
  for (let f: number = 0; f < triangles; ++f) {
    let piece: number = 0;
    let touched: boolean = false;
    for (let k: number = 0; k < 3; ++k) {
      const v: number = indices[3 * f + k]!;
      if (piece === 0 && owner[v] !== -1) piece = pieceOfTarget[owner[v]!]!;
      touched ||= touching !== undefined && active.has(touching[v]!);
    }
    if (touched) piece += offset;
    pieceOfTriangle[f] = piece;
    start[piece + 1] = start[piece + 1]! + 1;
  }
  for (let p: number = 0; p < pieces; ++p)
    start[p +
    1] = start[p +
    1]! + start[p]!;
  const order: Int32Array = new Int32Array(triangles);
  const next: Int32Array = start.slice(0, pieces);
  for (let f: number = 0; f < triangles; ++f) {
    const piece: number = pieceOfTriangle[f]!;
    const at: number = next[piece]!;
    order[at] = f;
    next[piece] = at + 1;
  }
  return { regions, order, start };
}
