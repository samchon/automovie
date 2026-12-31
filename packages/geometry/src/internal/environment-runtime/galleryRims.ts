import type { IAutoMovieVector3 } from "@automovie/interface";

import { meshWeldDistance } from "../mesh-topology/meshWeldDistance";
import { weldPoints } from "../mesh-topology/weldPoints";
import { addScaled, distance, dot, subtract } from "../vectors/vector3";
import type { IHollowedMatter } from "./IHollowedMatter";
import { collisionIndex } from "./collisionIndex";

/** Find the unpaired edges of the physical shell before decorative subdivision. */
export function galleryRims(triangles: readonly IHollowedMatter.ITriangle[]) {
  const corners = triangles.flatMap(({ a, b, c }) => [a, b, c]);
  const packed = corners.flatMap(({ x, y, z }) => [x, y, z]);
  const tolerance = meshWeldDistance(packed);
  const ids = weldPoints(packed, tolerance);
  const points: IAutoMovieVector3[] = [];
  const coarse = new Map<number, [number, number]>();
  const edges = new Map<number, [number, number]>();
  function pair(set: typeof edges, a: number, b: number): void {
    if (a === b) return;
    const key = Math.min(a, b) * ids.length + Math.max(a, b);
    if (!set.delete(key)) set.set(key, [a, b]);
  }
  for (const [i, id] of ids.entries()) {
    points[id] ??= corners[i]!;
    pair(coarse, id, ids[i % 3 === 2 ? i - 2 : i + 1]!);
  }
  if (!coarse.size) return { loops: [], broken: 0 };
  // A wall ending at a doorway splits a longer floor edge. Pair the subedges
  // too, using only unmatched endpoints within that edge's bounding box.
  const ends = new Set<number>();
  for (const [a, b] of coarse.values()) {
    ends.add(a);
    ends.add(b);
  }
  const nearby = collisionIndex([...ends].map((id) => ({
    id, bounds: { min: points[id]!, max: points[id]! },
  })));
  for (const [a, b] of coarse.values()) {
    const p = points[a]!;
    const q = points[b]!;
    const line = subtract(q, p);
    const length2 = dot(line, line);
    const interior: { id: number; t: number }[] = [];
    const min = (a: number, b: number) => Math.min(a, b) - tolerance;
    const max = (a: number, b: number) => Math.max(a, b) + tolerance;
    for (const { id } of nearby({
      min: { x: min(p.x, q.x), y: min(p.y, q.y), z: min(p.z, q.z) },
      max: { x: max(p.x, q.x), y: max(p.y, q.y), z: max(p.z, q.z) },
    })) {
      if (id === a || id === b) continue;
      const r = points[id]!;
      const t = dot(subtract(r, p), line) / length2;
      if (t > 0 && t < 1 && distance(addScaled(p, line, t), r) <= tolerance)
        interior.push({ id, t });
    }
    let start = a;
    for (const { id } of interior.sort((x, y) => x.t - y.t)) {
      pair(edges, start, id);
      start = id;
    }
    pair(edges, start, b);
  }
  const links = new Map<number, number[]>();
  function attach(a: number, b: number): void {
    let neighbors = links.get(a);
    if (!neighbors) links.set(a, neighbors = []);
    neighbors.push(b);
  }
  for (const [a, b] of edges.values()) {
    attach(a, b);
    attach(b, a);
  }
  const loops: IAutoMovieVector3[][] = [];
  let broken = 0;
  for (const id of links.keys()) {
    const stack = [id];
    const loop: IAutoMovieVector3[] = [];
    let degree = 0;
    let closed = true;
    while (stack.length) {
      const v = stack.pop()!;
      const row = links.get(v);
      if (!row) continue;
      links.delete(v);
      loop.push(points[v]!);
      degree += row.length;
      if (row.length !== 2) closed = false;
      stack.push(...row);
    }
    if (closed) loops.push(loop);
    else broken += degree / 2;
  }
  return { loops, broken };
}
