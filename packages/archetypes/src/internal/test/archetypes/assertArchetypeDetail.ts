import { AutoMovieCompilerModel } from "@automovie/compiler";
import type {
  IAutoMovieMesh,
  IAutoMovieModelDeclaration,
  IAutoMovieModelPart,
  IAutoMovieModelReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";

import { prepareArchetype } from "./prepareArchetype";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

/**
 * Compare one pair of declarations made with the same dimensions and seed.
 * Pass additional joint states to check travel and repeat for each contrasting build.
 */
export function assertArchetypeDetail<Id extends string, D extends string>(
  low: IAutoMovieModelDeclaration<Id, D>,
  high: IAutoMovieModelDeclaration<Id, D>,
  states: readonly IAutoMovieModelReader.IState[] = [],
): {
  base: readonly IAutoMovieModelPart[];
  detailed: readonly IAutoMovieModelPart[];
} {
  assert.deepEqual(high.draw, low.draw);
  const options = { tables: ["pose", "mesh", "solids"] } as const;
  const base = prepareArchetype(low, options);
  const detail = prepareArchetype(high, options);
  const { parts: original, ...physical } = base.model;
  const { parts, ...actual } = detail.model;
  assert.deepEqual(actual, physical);
  assert.deepEqual(detail.reader.joints, base.reader.joints);
  assert.notEqual(detail.publication.key, base.publication.key);
  const frames = (items: readonly IAutoMovieModelPart[]) =>
    items.map(({ geometry: _geometry, ...part }) => part);
  assert.deepEqual(frames(parts), frames(original));
  for (const state of [{}, ...states]) {
    const pose = (reader: IAutoMovieModelReader) => {
      const result = reader.read({ type: "pose", state });
      assert.deepEqual(result.warnings ?? [], []);
      const { parts, ...sites } = requireArchetypeFixture(result);
      const solids = reader.read({ type: "solids", state });
      assert.deepEqual(solids.warnings ?? [], []);
      return { sites, frames: frames(parts), solids: requireArchetypeFixture(solids) };
    };
    assert.deepEqual(pose(detail.reader), pose(base.reader));
  }
  // A fresh compiler cannot satisfy the repeat from a cached publication.
  const compiler = new AutoMovieCompilerModel();
  try {
    for (const [input, expected] of [[low, base], [high, detail]] as const) {
      const result = compiler.compile(input);
      assert.deepEqual(result.warnings ?? [], []);
      assert.deepEqual(requireArchetypeFixture(result), expected.publication);
    }
  } finally {
    compiler.close();
  }
  let changed: boolean = false;
  for (const [i, { id, geometry }] of parts.entries()) {
    if (isDeepStrictEqual(geometry, original[i]!.geometry)) continue;
    assert.ok(geometry.type === "mesh", id);
    checkSurface(geometry.mesh, id);
    const silhouette = (reader: IAutoMovieModelReader): number[] => {
      const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part: id, state: {} }));
      const extents: number[] = [];
      for (const x of [-1, 0, 1])
        for (const y of [-1, 0, 1])
          for (const z of [-1, 0, 1]) {
            if (!x && !y && !z) continue;
            let high: number = -Infinity;
            const p = mesh.positions;
            for (let n: number = 0; n < p.length; n += 3)
              high = Math.max(high, x * p[n]! + y * p[n + 1]! + z * p[n + 2]!);
            extents.push(high);
          }
      return extents;
    };
    const before: number[] = silhouette(base.reader);
    // Require a projected change beyond roundoff at the model's coordinate scale.
    changed ||= silhouette(detail.reader).some((value, i) =>
      Math.abs(value - before[i]!) > 64 * Number.EPSILON * Math.max(1, Math.abs(value), Math.abs(before[i]!)));
  }
  assert.ok(changed, "At least one rigid silhouette must change");
  return { base: original, detailed: parts };
}

/** Pair seams by position, including separate vertices for cap and wall normals. */
function checkSurface(mesh: IAutoMovieMesh, id: string): void {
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
  const edges: Set<number> = new Set();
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
      assert.ok(!edges.has(key), `${id} duplicate oriented edge`);
      edges.add(key);
    }
  }
  for (const key of edges)
    assert.ok(edges.has(edge(key % vertices.size, Math.floor(key / vertices.size))), `${id} open edge`);
  assert.ok(volume > 0 && Number.isFinite(volume), `${id} signed volume`);
}
