import type {
  IAutoMovieMesh,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawingFinish,
  IAutoMovieModelPart,
  IAutoMovieModelPublication,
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
  /** Published part names whose visible geometry changed. */
  drawn: ReadonlySet<string>;
  dimensions: IAutoMovieModelPublication.IRest["dimensions"];
  /** Least and greatest x, y and z of a named part at rest, as low and high detail show it. */
  extent: (name: string) => Record<"base" | "detailed", readonly number[]>;
} {
  assert.deepEqual(high.draw, low.draw);
  const options = { tables: ["pose", "mesh", "solids"] } as const;
  const base = prepareArchetype(low, options);
  const detail = prepareArchetype(high, options);
  const { parts: original, materials: looks, ...physical } = base.model;
  const { parts, materials, ...actual } = detail.model;
  assert.deepEqual(actual, physical);
  assert.deepEqual(detail.reader.joints, base.reader.joints);
  // One surface drawn over a part of several cells leaves its other cells clear.
  const clear: string | undefined = materials.length > looks.length ? materials.at(-1)!.id : undefined;
  if (clear !== undefined) assert.equal(materials.at(-1)!.opacity, 0);
  assert.deepEqual(clear === undefined ? materials : materials.slice(0, -1), looks);
  for (const [i, { id, name, material, geometry }] of parts.entries()) {
    if (material !== clear || clear === undefined) continue;
    assert.deepEqual(geometry, original[i]!.geometry, `${id} changed under a whole surface`);
    assert.ok(parts.some((part, j) => part.name === name && part.material !== clear &&
      !isDeepStrictEqual(part.geometry, original[j]!.geometry)), `${id} is hidden without a surface`);
  }
  const frames = (items: readonly IAutoMovieModelPart[]) =>
    items.map(({ geometry: _geometry, material: _material, ...part }) => part);
  assert.deepEqual(frames(parts), frames(original));
  assert.deepEqual(parts.map(({ material }, i) => material === clear ? original[i]!.material : material),
    original.map(({ material }) => material));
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
  const grouped: boolean = !!high.drawings?.some(({ form }) =>
    form.type === "group" || (form.type === "finish" && several(form)));
  let changed: boolean = false;
  const drawn: Set<string> = new Set();
  for (const [i, { id, geometry }] of parts.entries()) {
    if (isDeepStrictEqual(geometry, original[i]!.geometry)) continue;
    const name = parts[i]!.name;
    if (name !== null) drawn.add(name);
    assert.ok(geometry.type === "mesh", id);
    checkSurface(geometry.mesh, id, grouped);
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
    // A hollow such as a gutter leaves the silhouette and takes from the volume.
    const [own, plain] = [detail, base].map(({ reader }) =>
      enclosed(requireArchetypeFixture(reader.read({ type: "mesh", part: id, state: {} })).mesh));
    changed ||= Math.abs(own! - plain!) > 1e-9 * Math.abs(plain!);
  }
  assert.ok(changed, "At least one rigid silhouette or volume must change");
  const extent = (name: string): Record<"base" | "detailed", readonly number[]> => {
    const read = (reader: IAutoMovieModelReader, items: readonly IAutoMovieModelPart[]): readonly number[] => {
      const bounds: number[] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (const part of items) {
        if (part.name !== name || part.material === clear) continue;
        const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part: part.id, state: {} }));
        for (let n: number = 0; n < mesh.positions.length; ++n) {
          bounds[n % 3] = Math.min(bounds[n % 3]!, mesh.positions[n]!);
          bounds[3 + n % 3] = Math.max(bounds[3 + n % 3]!, mesh.positions[n]!);
        }
      }
      return bounds;
    };
    return { base: read(base.reader, original), detailed: read(detail.reader, parts) };
  };
  return { base: original, detailed: parts, drawn, dimensions: base.model.dimensions, extent };
}

/** The volume in a closed surface. */
function enclosed({ positions: p, indices }: IAutoMovieMesh): number {
  let volume: number = 0;
  for (let i: number = 0; i < (indices?.length ?? p.length / 3); i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => 3 * (indices?.[i + k] ?? i + k)) as [number, number, number];
    volume += p[a]! * (p[b + 1]! * p[c + 2]! - p[b + 2]! * p[c + 1]!) +
      p[a + 1]! * (p[b + 2]! * p[c]! - p[b]! * p[c + 2]!) + p[a + 2]! * (p[b]! * p[c + 1]! - p[b + 1]! * p[c]!);
  }
  return volume / 6;
}

/** Whether a finish is made of more than one closed body. */
function several({ bodies }: IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish, string>): boolean {
  return bodies.length > 1 || bodies.some(({ form, repeat }) =>
    repeat !== undefined || (form.type === "finish" && several(form)));
}

/**
 * Pair seams by position, including separate vertices for cap and wall normals. Bodies of
 * a group or a finish may share an edge, which then belongs to each of them.
 */
function checkSurface(mesh: IAutoMovieMesh, id: string, grouped: boolean): void {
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
