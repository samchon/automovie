import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";

/**
 * Pair seams by position, including separate vertices for cap and wall normals. Bodies of
 * a group or a finish may share an edge, which then belongs to each of them.
 */
export function assertDetailSurface(mesh: IAutoMovieMesh, id: string, grouped: boolean): void {
  const { positions: p, indices, normals } = mesh;
  assert.ok(normals && normals.length === p.length && !mesh.skin, id);
  assert.ok(p.every(Number.isFinite) && normals.every(Number.isFinite), id);
  const vertices: Map<string, number> = new Map();
  const ids: number[] = [];
  for (let i: number = 0; i < p.length; i += 3) {
    const key: string = `${p[i]},${p[i + 1]},${p[i + 2]}`;
    if (!vertices.has(key)) vertices.set(key, vertices.size);
    ids.push(vertices.get(key)!);
  }
  const edges: Map<number, number> = new Map();
  let volume: number = 0;
  const count: number = indices?.length ?? ids.length;
  const edge = (a: number, b: number): number => a * vertices.size + b;
  for (let i: number = 0; i < count; i += 3) {
    const a: number = 3 * (indices?.[i] ?? i);
    const b: number = 3 * (indices?.[i + 1] ?? i + 1);
    const c: number = 3 * (indices?.[i + 2] ?? i + 2);
    const cross = (j: number, k: number): number =>
      (p[b + j]! - p[a + j]!) * (p[c + k]! - p[a + k]!) -
      (p[b + k]! - p[a + k]!) * (p[c + j]! - p[a + j]!);
    const x: number = cross(1, 2);
    const y: number = cross(2, 0);
    const z: number = cross(0, 1);
    const normal = (j: number): number => normals[a + j]! + normals[b + j]! + normals[c + j]!;
    assert.ok(x * normal(0) + y * normal(1) + z * normal(2) > 0, `${id} triangle ${i / 3}`);
    volume += (p[a]! - p[0]!) * x + (p[a + 1]! - p[1]!) * y + (p[a + 2]! - p[2]!) * z;
    for (const [from, to] of [[a, b], [b, c], [c, a]] as const) {
      const key: number = edge(ids[from / 3]!, ids[to / 3]!);
      assert.ok(grouped || !edges.has(key), `${id} duplicate oriented edge`);
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  }
  for (const [key, times] of edges)
    assert.equal(edges.get(edge(key % vertices.size, Math.floor(key / vertices.size))), times, `${id} open edge`);
  assert.ok(volume > 0 && Number.isFinite(volume), `${id} signed volume`);
}
