import { AutoMovieGeometryModel, AutoMovieGeometryMeshRayQueryOperations } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../index";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";

// Proposed terms stay local to the investigation. No compiler consumes these.
type Draft =
  | { union: readonly Draft[] }
  | { cut: Draft; by: Draft }
  | { sweep: "stem" | "tine"; radius: number; count: number; length?: number }
  | { revolve: "bottle" | "cap"; neck: number; features: readonly string[] }
  | { drill: number; around: string; diameter: number }
  | { cage: "trunk"; limbs: number; length: number; skin: readonly string[] };

function antlerDraft(length: number): Draft {
  return {
    cut: { union: [
      { sweep: "stem", radius: 0.02, count: 1 },
      { sweep: "tine", radius: 0.01, count: 4, length },
    ] },
    by: { union: [
      { sweep: "stem", radius: 0.008, count: 1 },
      { sweep: "tine", radius: 0.005, count: 2, length },
    ] },
  };
}

function shakerDraft(neck: number): Draft {
  return { union: [
    { revolve: "bottle", neck, features: ["shoulder round", "lip chamfer", "band"] },
    {
      cut: { revolve: "cap", neck, features: ["dome"] },
      by: { drill: 12, around: "neck", diameter: 0.002 },
    },
  ] };
}

function bodyDraft(length: number): Draft {
  return { cage: "trunk", limbs: 4, length, skin: ["trunk", "limbs", "bend"] };
}

function port(x: number, y: number, z = 0, side = 0): IAutoMoviePartPort {
  return {
    accepts: "both",
    frame: {
      xyz: [x, y, z],
      xyzw: side === 0 ? [0, 0, 0, 1] : [0, 0, -side * Math.SQRT1_2, Math.SQRT1_2],
    },
  };
}

// A density of one lets the mass reader report the volumes that count.
function solid(
  shape: IAutoMoviePartLeaf.Shape,
  ports: IAutoMoviePartLeaf["ports"] = { base: port(0, 0) },
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({ element: { shape, material: "wood", weight: { type: "density", kgPerM3: 1 } }, ports });
}

function antler(length: number): IAutoMoviePartAssembly {
  const stem = solid({
    type: "tube",
    segments: 24,
    stations: [{ y: 0, outer: 0.02, inner: 0.008 }, { y: 0.3, outer: 0.02, inner: 0.008 }],
  }, {
    a: port(0, 0.06, 0, 1), b: port(0, 0.12, 0, -1),
    c: port(0, 0.18, 0, 1), d: port(0, 0.24, 0, -1),
  });
  const pair = (inner: number, keys: string[]) => AutoMovieArchetypePart.repeat(AutoMovieArchetypePart.use(solid({
    type: "tube", segments: 24,
    stations: [{ y: 0, outer: 0.01, inner }, { y: length, outer: 0.01, inner }],
  })), keys.map((key) => ({ key })));
  return AutoMovieArchetypePart.assemble({
    base: "stem",
    uses: { stem: AutoMovieArchetypePart.use(stem), hollow: pair(0.005, ["a", "b"]), solid: pair(0, ["c", "d"]) },
    joins: {
      a: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("stem", "a"), AutoMovieArchetypePart.ref("hollow", "base", "a")),
      b: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("stem", "b"), AutoMovieArchetypePart.ref("hollow", "base", "b")),
      c: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("stem", "c"), AutoMovieArchetypePart.ref("solid", "base", "c")),
      d: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("stem", "d"), AutoMovieArchetypePart.ref("solid", "base", "d")),
    },
  });
}

function shaker(neck: number): IAutoMoviePartAssembly {
  const bottle = solid({
    type: "tube", segments: 24,
    stations: [
      { y: 0, outer: 0.04 },
      { y: 0.003, outer: 0.04, inner: 0.037 },
      { y: 0.08, outer: 0.04, inner: 0.037, round: { radius: 0.005 } },
      { y: 0.1, outer: neck, inner: neck - 0.003 },
      { y: 0.105, outer: neck, inner: neck - 0.003 },
      { y: 0.106, outer: neck + 0.002, inner: neck - 0.003 },
      { y: 0.11, outer: neck + 0.002, inner: neck - 0.003 },
      { y: 0.111, outer: neck, inner: neck - 0.003 },
      { y: 0.119, outer: neck, inner: neck - 0.003 },
      { y: 0.12, outer: neck - 0.001, inner: neck - 0.003 },
    ],
  }, { lip: port(0, 0.12) });
  // Twelve solid sectors bridge the rim and crown. The gaps have radial sides.
  const rim = solid({
    type: "tube", segments: 24, stations: [
      { y: 0, outer: neck, inner: neck - 0.003 },
      { y: 0.004, outer: neck, inner: neck * 0.7 },
      { y: 0.007, outer: neck * 0.8, inner: neck * 0.7 },
    ],
  });
  const crown = solid({
    type: "tube", segments: 24, stations: [
      { y: 0.004, outer: neck * 0.4 },
      { y: 0.009, outer: neck * 0.4 },
      { y: 0.01, outer: neck * 0.2 },
    ],
  });
  const bridges = Array.from({ length: 12 }, (_, i) => solid({
    type: "tube", segments: 4, arc: { from: 30 * i, to: 30 * i + 24 },
    stations: [
      { y: 0.004, outer: neck * 0.7, inner: neck * 0.4 },
      { y: 0.007, outer: neck * 0.7, inner: neck * 0.4 },
      { y: 0.009, outer: neck * 0.5, inner: neck * 0.4 },
    ],
  }));
  const cap = [rim, crown, ...bridges];
  return AutoMovieArchetypePart.assemble({
    base: "bottle",
    uses: { bottle: AutoMovieArchetypePart.use(bottle), ...Object.fromEntries(cap.map((part, i) => ["cap" + i, AutoMovieArchetypePart.use(part)])) },
    joins: Object.fromEntries(cap.map((_, i) =>
      ["seat" + i, AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("bottle", "lip"), AutoMovieArchetypePart.ref("cap" + i, "base"))])),
  });
}

function body(length: number): IAutoMoviePartAssembly {
  const trunk = solid({ type: "box", width: 0.1, height: 0.2, depth: 0.04 }, {
    a: port(0.05, 0.06), b: port(0.05, -0.06), c: port(-0.05, 0.06), d: port(-0.05, -0.06),
  });
  const limb = solid({ type: "box", width: length, height: 0.03, depth: 0.03 }, {
    left: port(-length / 2, 0), right: port(length / 2, 0),
  });
  return AutoMovieArchetypePart.assemble({
    base: "trunk",
    uses: {
      trunk: AutoMovieArchetypePart.use(trunk),
      limb: AutoMovieArchetypePart.repeat(AutoMovieArchetypePart.use(limb), ["a", "b", "c", "d"].map((key) => ({ key }))),
    },
    joins: {
      bend: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("trunk", "a"), AutoMovieArchetypePart.ref("limb", "left", "a"), [0, 90]),
      b: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trunk", "b"), AutoMovieArchetypePart.ref("limb", "left", "b")),
      c: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trunk", "c"), AutoMovieArchetypePart.ref("limb", "right", "c")),
      d: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trunk", "d"), AutoMovieArchetypePart.ref("limb", "right", "d")),
    },
    controls: { bend: { joint: "bend" } },
    ports: { tip: AutoMovieArchetypePart.ref("limb", "right", "a") },
  });
}

function openEdges(mesh: IAutoMovieMesh): number {
  const counts = new Map<string, number>();
  const point = (i: number) => {
    const j = 3 * (mesh.indices?.[i] ?? i);
    return mesh.positions.slice(j, j + 3).join(",");
  };
  const n = mesh.indices?.length ?? mesh.positions.length / 3;
  for (let i = 0; i < n; i += 3)
    for (let k = 0; k < 3; ++k) {
      const edge = [point(i + k), point(i + (k + 1) % 3)].sort().join("/");
      counts.set(edge, (counts.get(edge) ?? 0) + 1);
    }
  return [...counts.values()].filter((count) => count === 1).length;
}

function numbers(value: unknown): number[] {
  if (typeof value === "number") return [value];
  return value && typeof value === "object" ? Object.values(value).flatMap(numbers) : [];
}

function changes(first: unknown, next: unknown): number {
  const a = numbers(first);
  const b = numbers(next);
  assert.equal(a.length, b.length);
  return a.filter((value, i) => value !== b[i]).length;
}

const near = (actual: number, expected: number): void =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} vs ${expected}`);

for (const [name, make, draft, first, next, pieces, edits] of [
  ["antler", antler, antlerDraft, 0.1, 0.15, 5, 2],
  ["shaker", shaker, shakerDraft, 0.02, 0.025, 15, 95],
  ["body", body, bodyDraft, 0.1, 0.18, 5, 3],
] as const)
  test(`states each subject from public terms — ${name}`, () => {
    const before = make(first);
    const after = make(next);
    assert.ok(numbers(before).length > numbers(draft(first)).length);
    assert.equal(changes(before, after), edits);
    assert.equal(changes(draft(first), draft(next)), name === "body" ? 1 : 2);
    const fixture = openPartFixture({ before, after });
    try {
      for (const [id, size] of [["before", first], ["after", next]] as const) {
        const ref = { type: "reference", target: "part-model", id } as const;
        const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
        // Each tube can occupy several convex cells.
        assert.equal(new Set(scene.parts.map(({ id }) => id.split(":")[0])).size, pieces);
        const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, {
          tables: ["mesh"], sites: [],
        }));
        {
          const meshes = scene.parts.map(({ id: part }) =>
            requireArchetypeFixture(reader.read({ type: "mesh", part, state: {} })).mesh);
          assert.equal(meshes.reduce((n, mesh) => n + openEdges(mesh), 0), 0);
          const rays = meshes.map((mesh) => AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(mesh));
          const { min, max } = fixture.extent(id);
          const volume = fixture.weigh(id).mass;
          if (name === "antler") {
            near(max.x - min.x, 2 * size);
            near(max.y - min.y, 0.3);
            // Each 24-sided section consists of 24 triangles of angle 15 degrees.
            near(volume, 12 * Math.sin(Math.PI / 12) * (0.0001008 + 0.00035 * size));
            // The stem wall still blocks both bores. The overlapping collars count twice.
            for (const side of [-1, 1])
              assert.ok(rays.some((ray) => ray.nearestHit(
                [side * size, side === 1 ? 0.06 : 0.12, 0], [-side, 0, 0], size,
              ) !== null));
          } else if (name === "shaker") {
            near(max.x - min.x, 0.08);
            near(max.y - min.y, 0.13);
            // The straight 77 mm wall alone holds 55 cm³. The ends and shoulder
            // fit in a 3 mm floor, 20 mm of wall and a solid neck and cap.
            assert.ok(volume > 0.000055 && volume < 0.00015, String(volume));
            for (let i = 0; i < 12; ++i)
              for (const angle of [12, 27]) {
                const theta = (30 * i + angle) * Math.PI / 180;
                const r = 0.55 * size;
                const hit = rays.some((ray) => ray.nearestHit(
                  [r * Math.cos(theta), 0.14, r * Math.sin(theta)], [0, -1, 0], 0.02,
                ) !== null);
                assert.equal(hit, angle === 12, `sector ${i}, angle ${angle}`);
              }
          } else {
            near(max.x - min.x, 0.1 + 2 * size);
            near(max.y - min.y, 0.2);
            near(volume, 0.0008 + 0.0036 * size);
            near(fixture.port(id, "tip", { bend: 90 }).at[2], -size);
            // The five closed shells have no shared skin across any root.
            assert.equal(meshes.filter((mesh) => mesh.skin !== null).length, 0);
          }
        }
      }
    } finally {
      fixture.close();
    }
  });

// All dimensions in these two section integrals are millimetres.
// A right half-width at z is linear between consecutive vertices of a 24-gon.
function antlerOverlap(): number {
  const radii = [5, 8, 10, 20];
  const heights = (r: number) => Array.from({ length: 7 }, (_, i) => r * Math.sin(i * Math.PI / 12));
  const levels = [...new Set([0, 10, ...radii.flatMap(heights).filter((z) => z < 10)])].sort((a, b) => a - b);
  const half = (r: number, z: number) => {
    if (z >= r) return 0;
    const i = heights(r).findIndex((value) => value > z);
    const mid = (i - 0.5) * Math.PI / 12;
    return (r * Math.cos(Math.PI / 24) - z * Math.sin(mid)) / Math.cos(mid);
  };
  // One side of the stem, both sides of each tine, two hollow and two solid tines.
  const area = (z: number) => (half(20, z) - half(8, z)) * 4 * (2 * half(10, z) - half(5, z));
  let volume = 0;
  for (let i = 1; i < levels.length; ++i) {
    const a = levels[i - 1]!;
    const b = levels[i]!;
    // Simpson integrates the product of two linear widths exactly. Reflect in z.
    volume += (b - a) * (area(a) + 4 * area((a + b) / 2) + area(b)) / 3;
  }
  return volume;
}

// The rim and crown take 15-degree chords. Each bridge takes 6-degree chords.
// Split where the two chords cross. The area between them on either side is
// the difference of two triangles with their apex at the axis.
function capOverlap(neck: number): number {
  const rad = Math.PI / 180;
  const chord = (pitch: number, angle: number) => {
    const mid = (Math.floor(angle / pitch) + 0.5) * pitch * rad;
    return (at: number) => Math.cos(pitch * rad / 2) / Math.cos(at * rad - mid);
  };
  let volume = 0;
  const knots = [0, 6, 12, 15, 18, 24];
  for (let i = 1; i < knots.length; i++) {
    const a = knots[i - 1]!;
    const b = knots[i]!;
    const sector = chord(6, (a + b) / 2);
    const ring = chord(15, (a + b) / 2);
    const difference = (t: number) => sector(t) - ring(t);
    const add = (u: number, v: number) => {
      const area = (sector(u) * sector(v) - ring(u) * ring(v)) * Math.sin((v - u) * rad) / 2;
      // Bridges meet the rim for 3 mm of height, the crown for 5 mm.
      volume += area > 0 ? area * (0.7 * neck) ** 2 * 3 : -area * (0.4 * neck) ** 2 * 5;
    };
    if (difference(a) * difference(b) < 0) {
      let left = a, right = b;
      for (let j = 0; j < 48; j++) {
        const mid = (left + right) / 2;
        if (difference(a) * difference(mid) > 0) left = mid;
        else right = mid;
      }
      add(a, left);
      add(left, b);
    } else add(a, b);
  }
  return volume * 12;
}

// Compare corresponding triangles. On a triangle, the norm of a linear
// displacement is bounded by the largest displacement of its three corners.
function maximumDelta(a: Pick<IAutoMovieMesh, "positions" | "indices">, b: Pick<IAutoMovieMesh, "positions" | "indices">): number {
  assert.deepEqual(a.indices, b.indices);
  assert.equal(a.positions.length, b.positions.length);
  let largest = 0;
  for (let i = 0; i < a.positions.length; i += 3)
    largest = Math.max(largest, Math.hypot(
      a.positions[i]! - b.positions[i]!,
      a.positions[i + 1]! - b.positions[i + 1]!,
      a.positions[i + 2]! - b.positions[i + 2]!,
    ));
  return largest;
}

test("measures the solid against the drawing", () => {
  // Local extents in metres, fixed before either model is built.
  const features = {
    antler: { boreWall: 0.005, stemWall: 0.012 },
    shaker: { lip: 0.001, raisedBand: 0.002, capHole: 0.002 },
  };
  for (const [id, make, sizes] of [
    ["antler", antler, [0.1, 0.15]],
    ["shaker", shaker, [0.02, 0.025]],
  ] as const) {
    for (const size of sizes) {
      const compiled = requireArchetypeFixture(AutoMovieGeometryModel.assemblePart({
        id, root: { part: make(size) }, detail: "high",
      }));
      const drawing = requireArchetypeFixture(AutoMovieGeometryModel.realizePartAppearance(compiled));
      const parts = new Map(drawing.parts.map((part) => [part.id, part]));
      assert.equal(parts.size, compiled.scene.parts.length);
      assert.ok(parts.size > 0);
      let maximum = 0;
      for (const solid of compiled.scene.parts) {
        const drawn = parts.get(solid.id)!;
        assert.deepEqual(drawn.transform, solid.transform);
        assert.equal(solid.geometry.type, "mesh");
        assert.equal(drawn.geometry.type, "mesh");
        maximum = Math.max(maximum, maximumDelta(solid.geometry.mesh, drawn.geometry.mesh));
      }
      assert.equal(maximum, 0);
      for (const extent of Object.values(features[id])) assert.ok(maximum <= 0.005 * extent);
      // Matching drawings leave both the blocked bores and the counted overlap.
      if (id === "antler") near(antlerOverlap(), 14804.74319016);
      else near(capOverlap(size * 1000), size === 0.02 ? 14.780752745 : 23.094926164);
    }
  }
  // The same comparison detects a 4 mm displacement against a 2 mm limit.
  const triangle = { indices: null, positions: [0, 0, 0, 0.4, 0, 0, 0, 0.4, 0] };
  const distance = maximumDelta(triangle, { indices: null, positions: [0, 0, 0, 0.4, 0, 0, 0, 0.4, 0.004] });
  assert.equal(distance, 0.004);
  assert.ok(distance > 0.005 * 0.4);
});
