import type {
  IAutoMovieGeometry,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePart,
  IAutoMoviePartModel,
  IAutoMoviePartUse,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { IPartFixture } from "./IPartFixture";
import { assertDetailSurface } from "./assertDetailSurface";
import { openPartFixture } from "./openPartFixture";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

type PartSpecimen = IAutoMoviePart | IAutoMoviePartModel | IAutoMoviePartUse;

/** Compile one low and high detail pair of a part and read the published appearances. */
export function readPartDetailPair(
  plain: PartSpecimen,
  coarse: PartSpecimen,
  fine: PartSpecimen,
  states: readonly IAutoMovieModelReader.IState[] = [],
): {
  readonly fixture: IPartFixture;
  readonly low: IAutoMovieModel;
  readonly high: IAutoMovieModel;
  readonly base: readonly IAutoMovieModelPart[];
  readonly detailed: readonly IAutoMovieModelPart[];
  readonly drawn: ReadonlySet<string>;
  readonly names: readonly string[];
  readonly shows: (target: string, name: string | null) => boolean;
  readonly before: (part: string) => readonly IAutoMovieVector3[];
  readonly after: (part: string) => readonly IAutoMovieVector3[];
  readonly dimensions: IAutoMovieModelProducts["dimensions"];
  readonly extent: (name: string) => Record<"base" | "detailed", readonly number[]>;
} {
  const original = asUse(plain);
  const lowUse = asUse(coarse, "low");
  const highUse = asUse(fine, "high");
  assert.ok(!Object.hasOwn(lowUse.draw?.fixed ?? {}, "detail"), "detail leaked into dimensions");
  assert.deepEqual(stripDetail(lowUse), stripDetail(original));
  assert.deepEqual(stripDetail(highUse), stripDetail(original));
  const fixture = openPartFixture({ low: lowUse, high: highUse });
  try {
    assert.deepEqual(fixture.weigh("high"), fixture.weigh("low"));
    assert.deepEqual(fixture.extent("high"), fixture.extent("low"));
    assert.deepEqual(fixture.sites("high"), fixture.sites("low"));
    const low = requireArchetypeFixture(fixture.compiler.parts.appearance("low"));
    const high = requireArchetypeFixture(fixture.compiler.parts.appearance("high"));
    const { parts: originalParts, materials: looks, ...physical } = low;
    const { parts, materials, ...actual } = high;
    assert.deepEqual([physical.id, physical.name], ["low", "low"]);
    assert.deepEqual(actual, { ...physical, id: "high", name: "high" });
    const clear: string | undefined = materials.length > looks.length ? materials.at(-1)!.id : undefined;
    if (clear !== undefined) assert.equal(materials.at(-1)!.opacity, 0);
    assert.deepEqual(clear === undefined ? materials : materials.slice(0, -1), looks);
    const frames = (items: readonly IAutoMovieModelPart[]) =>
      items.map(({ geometry: _geometry, material: _material, ...part }) => part);
    assert.deepEqual(frames(parts), frames(originalParts));
    const prepare = (id: string): IAutoMovieModelReader =>
      requireArchetypeFixture(fixture.compiler.model.prepare(
        { target: "part-model", id },
        { tables: ["pose"], sites: fixture.sites(id) },
      ));
    const beforePose = prepare("low");
    const afterPose = prepare("high");
    for (const state of [{}, ...states]) {
      const pose = (reader: IAutoMovieModelReader) => {
        const { parts, affordances } = requireArchetypeFixture(reader.read({ type: "pose", state }));
        return { frames: frames(parts), affordances };
      };
      assert.deepEqual(pose(afterPose), pose(beforePose));
    }
    const names = [...new Set(parts.map(({ name }) => name).filter((name): name is string => name !== null))];
    const shows = (target: string, name: string | null): boolean =>
      name !== null && (name === target || name.startsWith(target));
    const drawn: Set<string> = new Set();
    let changed: boolean = false;
    for (const [i, { id, geometry, name }] of parts.entries()) {
      const source = originalParts[i]!;
      if (JSON.stringify(geometry) === JSON.stringify(source.geometry)) continue;
      if (name !== null) drawn.add(name);
      assert.ok(geometry.type === "mesh", id);
      assertDetailSurface(geometry.mesh, id, false);
      if (changed) continue;
      const silhouette = (item: IAutoMovieGeometry): number[] => {
        const extents: number[] = [];
        const mesh = item.type === "mesh" ? item.mesh : undefined;
        if (mesh === undefined) return extents;
        for (const x of [-1, 0, 1])
          for (const y of [-1, 0, 1])
            for (const z of [-1, 0, 1]) {
              if (!x && !y && !z) continue;
              let most: number = -Infinity;
              const p = mesh.positions;
              for (let n: number = 0; n < p.length; n += 3)
                most = Math.max(most, x * p[n]! + y * p[n + 1]! + z * p[n + 2]!);
              extents.push(most);
            }
        return extents;
      };
      const before = silhouette(source.geometry);
      changed = silhouette(geometry).some((value, index) =>
        Math.abs(value - before[index]!) > 64 * Number.EPSILON * Math.max(1, Math.abs(value), Math.abs(before[index]!)));
    }
    assert.ok(changed, "At least one rigid silhouette or volume must change");
    const points = (model: IAutoMovieModel) => (part: string): readonly IAutoMovieVector3[] =>
      model.parts
        .filter((item) => shows(part, item.name) && item.geometry.type === "mesh")
        .flatMap((item) => {
          const positions = item.geometry.type === "mesh" ? item.geometry.mesh.positions : [];
          return Array.from({ length: positions.length / 3 }, (_, i) =>
            ({ x: positions[3 * i]!, y: positions[3 * i + 1]!, z: positions[3 * i + 2]! }));
        });
    const extent = (name: string): Record<"base" | "detailed", readonly number[]> => {
      const read = (items: readonly IAutoMovieModelPart[]): readonly number[] => {
        const bounds: number[] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
        for (const part of items) {
          if (!shows(name, part.name) || part.material === clear) continue;
          if (part.geometry.type !== "mesh") continue;
          const positions = part.geometry.mesh.positions;
          for (let n: number = 0; n < positions.length; ++n) {
            bounds[n % 3] = Math.min(bounds[n % 3]!, positions[n]!);
            bounds[3 + n % 3] = Math.max(bounds[3 + n % 3]!, positions[n]!);
          }
        }
        return bounds;
      };
      return { base: read(originalParts), detailed: read(parts) };
    };
    const dimensions = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "low" },
        { type: "dimensions" },
      ),
    );
    return {
      fixture, low, high, base: originalParts, detailed: parts, drawn, names, shows,
      before: points(low), after: points(high),
      dimensions,
      extent,
    };
  } catch (error) {
    fixture.close();
    throw error;
  }
}

function asUse(
  made: PartSpecimen,
  detail?: "low" | "high",
): IAutoMoviePartUse {
  if ("part" in made) return made;
  if (made.type === "part-model") return made.root;
  return AutoMovieArchetypePart.use(made, detail === undefined ? {} : { detail });
}

function stripDetail(use: IAutoMoviePartUse): IAutoMoviePartUse {
  const { detail: _detail, ...rest } = use;
  return rest;
}
