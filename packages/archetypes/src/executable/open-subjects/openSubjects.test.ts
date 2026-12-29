import { AutoMovieGeometryMeshRayQueryOperations as Rays } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart as A } from "../../index";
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
  return A.leaf({ element: { shape, material: "wood", weight: { type: "density", kgPerM3: 1 } }, ports });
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
  const pair = (inner: number, keys: string[]) => A.repeat(A.use(solid({
    type: "tube", segments: 24,
    stations: [{ y: 0, outer: 0.01, inner }, { y: length, outer: 0.01, inner }],
  })), keys.map((key) => ({ key })));
  return A.assemble({
    base: "stem",
    uses: { stem: A.use(stem), hollow: pair(0.005, ["a", "b"]), solid: pair(0, ["c", "d"]) },
    joins: {
      a: A.fixed(A.ref("stem", "a"), A.ref("hollow", "base", "a")),
      b: A.fixed(A.ref("stem", "b"), A.ref("hollow", "base", "b")),
      c: A.fixed(A.ref("stem", "c"), A.ref("solid", "base", "c")),
      d: A.fixed(A.ref("stem", "d"), A.ref("solid", "base", "d")),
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
  return A.assemble({
    base: "bottle",
    uses: { bottle: A.use(bottle), ...Object.fromEntries(cap.map((part, i) => ["cap" + i, A.use(part)])) },
    joins: Object.fromEntries(cap.map((_, i) =>
      ["seat" + i, A.fixed(A.ref("bottle", "lip"), A.ref("cap" + i, "base"))])),
  });
}

function body(length: number): IAutoMoviePartAssembly {
  const trunk = solid({ type: "box", width: 0.1, height: 0.2, depth: 0.04 }, {
    a: port(0.05, 0.06), b: port(0.05, -0.06), c: port(-0.05, 0.06), d: port(-0.05, -0.06),
  });
  const limb = solid({ type: "box", width: length, height: 0.03, depth: 0.03 }, {
    left: port(-length / 2, 0), right: port(length / 2, 0),
  });
  return A.assemble({
    base: "trunk",
    uses: {
      trunk: A.use(trunk),
      limb: A.repeat(A.use(limb), ["a", "b", "c", "d"].map((key) => ({ key }))),
    },
    joins: {
      bend: A.hinge(A.ref("trunk", "a"), A.ref("limb", "left", "a"), [0, 90]),
      b: A.fixed(A.ref("trunk", "b"), A.ref("limb", "left", "b")),
      c: A.fixed(A.ref("trunk", "c"), A.ref("limb", "right", "c")),
      d: A.fixed(A.ref("trunk", "d"), A.ref("limb", "right", "d")),
    },
    controls: { bend: { joint: "bend" } },
    ports: { tip: A.ref("limb", "right", "a") },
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
          const rays = meshes.map((mesh) => Rays.createMeshRayCaster(mesh));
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
