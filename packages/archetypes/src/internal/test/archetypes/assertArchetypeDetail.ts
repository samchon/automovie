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

import { assertDetailSurface } from "./assertDetailSurface";
import { prepareArchetype } from "./prepareArchetype";
import { drawnPoints } from "./drawnPoints";
import { readDrawingOccurrences } from "./readDrawingOccurrences";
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
  names: readonly string[];
  shows: ReturnType<typeof readDrawingOccurrences>["shows"];
  before: ReturnType<typeof drawnPoints>;
  after: ReturnType<typeof drawnPoints>;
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
  const { parts: stated, drawings: active, mirrors, shows } = readDrawingOccurrences(high, detail.model);
  const names = active.map(({ part }) => typeof part === "string" ? part : part.path[0]!);
  const images = new Map<string, string>();
  for (const { pairs } of mirrors)
    for (const [from, to] of Object.entries(pairs)) {
      if (!names.includes(from) || stated.some((part) => part.id === to)) continue;
      names.push(to);
      images.set(to, images.get(from) ?? from);
    }
  const occurrences = new Map<string | null, number>();
  let changed: boolean = false;
  const drawn: Set<string> = new Set();
  for (const [i, { id, geometry }] of parts.entries()) {
    const name = parts[i]!.name;
    const ordinal = occurrences.get(name) ?? 0;
    occurrences.set(name, ordinal + 1);
    if (isDeepStrictEqual(geometry, original[i]!.geometry)) continue;
    if (name !== null) drawn.add(name);
    assert.ok(geometry.type === "mesh", id);
    const grouped = active.some(({ part, form }, j) => {
      if (form.type !== "group" && !(form.type === "finish" && several(form))) return false;
      const target = names[j]!;
      if (!shows(target, name) && !names.some((alias) =>
        images.get(alias) === target && shows(alias, name))) return false;
      if (typeof part === "string" || part.feature === undefined) return true;
      if (typeof part.feature === "number") return part.feature === ordinal;
      return typeof part.feature === "string" &&
        stated.find(({ id }) => id === target)?.features?.[part.feature] === ordinal;
    });
    assertDetailSurface(geometry.mesh, id, grouped);
    const read = (reader: IAutoMovieModelReader): IAutoMovieMesh => {
      const result = reader.read({ type: "mesh", part: id, state: {} });
      assert.deepEqual(result.warnings ?? [], []);
      return requireArchetypeFixture(result).mesh;
    };
    const plain = read(base.reader);
    const own = read(detail.reader);
    if (changed) continue;
    const silhouette = (mesh: IAutoMovieMesh): number[] => {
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
    const before: number[] = silhouette(plain);
    // Require a projected change beyond roundoff at the model's coordinate scale.
    changed = silhouette(own).some((value, i) =>
      Math.abs(value - before[i]!) > 64 * Number.EPSILON * Math.max(1, Math.abs(value), Math.abs(before[i]!)));
    // A hollow such as a gutter leaves the silhouette and takes from the volume.
    if (!changed) {
      const volume = enclosed(plain);
      changed = Math.abs(enclosed(own) - volume) > 1e-9 * Math.abs(volume);
    }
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
  for (const image of images.keys())
    assert.ok([...drawn].some((id) => shows(image, id)), image);
  return { base: original, detailed: parts, drawn, names, shows,
    before: drawnPoints(low, base, shows), after: drawnPoints(high, detail, shows), dimensions: base.model.dimensions, extent };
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


