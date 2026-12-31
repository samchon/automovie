import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieModelPart, IAutoMovieModelPublication } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeSword } from "./AutoMovieArchetypeSword";

const compiler = new AutoMovieCompiler({ capacity: 32 * 1024 * 1024 });
afterAll(() => compiler.close());

const KINDS: readonly AutoMovieArchetypeSword.Kind[] = [
  "longsword",
  "armingSword",
  "sabre",
  "katana",
  "rapier",
  "dagger",
  "knife",
];

const BLADE_LENGTHS: Readonly<Record<AutoMovieArchetypeSword.Kind, number>> = {
  longsword: 0.9,
  armingSword: 0.8,
  sabre: 0.835,
  katana: 0.72,
  rapier: 1.04,
  dagger: 0.33,
  knife: 0.178,
};

function pieceParts(model: IAutoMovieModelPublication.IRest, piece: string): string[] {
  const matched = model.parts
    .filter(
      ({ id, name }) =>
        name === piece || id === piece || id === `${piece}:${piece}` || id.startsWith(`["${piece}:${piece}",`),
    )
    .map(({ id }) => id);
  assert.ok(matched.length > 0, piece);
  return matched;
}

test.each(KINDS)("ends a %s's point a blade length from the guard and balances it on the centre plane", (kind): void => {
  const { model } = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypePart.model(`sword-${kind}`, AutoMovieArchetypePart.use(AutoMovieArchetypeSword.part({ kind })))),
  );
  const point = model.affordances.find(({ id }) => id === "tip")!.frame.translation;
  assert.ok(Math.abs(AutoMovieGeometryVector3.length(point) - BLADE_LENGTHS[kind]) <= 1e-12);
  const centre = model.properties!.centerOfMass;
  assert.ok(Math.abs(centre.x) <= 1e-9);
});

// Albion Swords' pages of the Crecy, Regent, Knight and Poitiers: overall and blade length, and
// weight, metres and kilograms.
test.each([
  [{ kind: "longsword" as const, model: "crecy" as const }, 1.137, 0.9, 1.39],
  [{ kind: "longsword" as const, model: "regent" as const }, 1.22, 0.94, 1.59],
  [{ kind: "armingSword" as const, model: "knight" as const }, 0.968, 0.8, 1.2],
  [{ kind: "armingSword" as const, model: "poitiers" as const }, 0.9477, 0.7779, 1.19],
] as const)("has its maker's sizes: %o", (params, length, blade, mass): void => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypePart.model(`albion-${params.model}`, AutoMovieArchetypePart.use(AutoMovieArchetypeSword.part(params)))),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
  );
  const { mass: weight } = publication.model.properties!;
  for (const [name, size, figure] of [
    ["length", archetypeExtent(reader, "y").size, length],
    ["blade", archetypeExtent(reader, "y", pieceParts(publication.model, "blade")).size, blade],
    ["mass", weight, mass],
  ] as const)
    assert.ok(Math.abs(size - figure) <= 1e-6, `${name}: ${size} is not ${figure}`);
});

test("builds a sword of its author's own sizes in the kinds that have read models", (): void => {
  for (const params of [
    { kind: "longsword" as const, bladeLength: 0.95, bladeWidth: 0.048, hiltLength: 0.28, kg: 1.7 },
    { kind: "armingSword" as const, bladeLength: 0.7, bladeWidth: 0.05, hiltLength: 0.17, kg: 1.05 },
    { kind: "sabre" as const, kg: 1.1 },
  ] as const) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypePart.model(`own-${params.kind}`, AutoMovieArchetypePart.use(AutoMovieArchetypeSword.part(params)))),
    );
    assert.ok(Math.abs(publication.model.properties!.mass - params.kg) <= 1e-9, params.kind);
    if ("bladeLength" in params && params.bladeLength !== undefined) {
      const tip = publication.model.affordances.find(({ id }) => id === "tip")!.frame.translation;
      assert.ok(Math.abs(AutoMovieGeometryVector3.length(tip) - params.bladeLength) <= 1e-12, params.kind);
    }
  }
});

test("keeps the maker's blade, balance and contacts when dressing the grip and guard", () => {
  const create = (detail: "low" | "high", guardWidth: number) =>
    requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeSword.create({
      kind: "longsword", model: "crecy", detail,
      colors: { grip: "#592611" }, build: { guardWidth },
    }, 42)));
  for (const width of [0.012, 0.055]) {
    const plain = create("low", width);
    const dressed = create("high", width);
    assert.deepEqual(dressed.model.properties, plain.model.properties);
    assert.deepEqual(dressed.model.affordances, plain.model.affordances);
    assertNear(dressed.model.properties!.mass, 1.39, "Crecy mass");
    assertNear(dressed.model.properties!.centerOfMass.y, 0.1016, "Crecy balance");
    const site = (id: string) => dressed.model.affordances.find((entry) => entry.id === id)!.frame.translation;
    assertNear(site("tip").y, 0.9, "point");
    assert.ok(site("edge").z > 0 && site("falseEdge").z < 0 && site("flat").x > 0);
    const scene = requireArchetypeFixture(compiler.model.product(dressed, { type: "scene" }));
    const grip = scene.parts.find(({ name, id }) => name === "grip" || id === "grip");
    assert.ok(grip && grip.geometry.type === "mesh");
    assert.equal(scene.materials.find(({ id }) => id === grip.material)?.baseColor.hex, "#592611");
    const p = grip.geometry.mesh.positions;
    const ys = Array.from(p).filter((_, i) => i % 3 === 1);
    const low = Math.min(...ys);
    const length = Math.max(...ys) - low;
    assertNear(length, 0.175, "237 mm hilt less a 12 mm guard and a 50 mm pommel");
    // At 3% of the grip the flat side has narrowed from 82% to 80.56% of the radius.
    const ring = Array.from(p).filter((_, i) =>
      i % 3 === 0 && Math.abs(p[i + 1]! - low - 0.03 * length) <= 1e-12);
    assertNear(Math.max(...ring) - Math.min(...ring), 0.024168, "wound grip across the flats");
    const guard = scene.parts.find(({ name, id }) => name === "guard" || id === "guard");
    assert.ok(guard && guard.geometry.type === "mesh");
    const heights = Array.from(guard.geometry.mesh.positions).filter((_, i) => i % 3 === 1);
    // The plate has four stations along Y. The projecting arms have many heights round each section.
    const count = new Set(heights).size;
    if (width === 0.055) assert.equal(count, 4);
    else assert.ok(count > 4);
  }
});

test("refuses a fuller crossing either edge, reversing its runout or cutting through the web", () => {
  const fuller = { place: 0, width: 0.4, depth: 0.5, full: 0.4, ends: 0.7 };
  for (const [change, reason] of [
    [{ place: 0.4 }, /between the edge and the back/],
    [{ place: -0.4 }, /between the edge and the back/],
    [{ ends: 0.3 }, /runs out/],
    [{ depth: 1 }, /leave a web/],
  ] as const)
    assertArchetypeFault(AutoMovieArchetypeSword.create({
      kind: "longsword", model: "crecy", build: { fuller: { ...fuller, ...change } },
    }), reason);
});

test("edges a curved blade on the outside of its curve", (): void => {
  for (const kind of ["sabre", "katana"] as const) {
    readObjects({ sword: AutoMovieArchetypeSword.part({ kind }) }, ({ site }) => {
      const point: number = site("sword", "tip").at[2];
      const edgeZ: number = site("sword", "edge").at[2];
      assert.ok(point < 0 && edgeZ > point / 2, `${kind}: point ${point}, edge ${edgeZ}`);
    });
  }
});

test("lays a fuller along the blade and keeps the mass", (): void => {
  for (const [kind, kg] of [["longsword", 1.39], ["sabre", 0.83]] as const) {
    const sword = AutoMovieArchetypeSword.part({
      kind,
      kg,
      build: {
        fuller: { place: -0.05, width: 0.35, depth: 0.5, full: 0.6, ends: 0.75 },
      },
    });
    const fixture = openPartFixture({ sword });
    try {
      assert.ok(Math.abs(fixture.weigh("sword").mass - kg) <= 1e-9, kind);
    } finally {
      fixture.close();
    }
  }
});

test("turns a reverse grip end for end", (): void => {
  for (const kind of ["dagger", "knife"] as const) {
    readObjects({ sword: AutoMovieArchetypeSword.part({ kind }) }, ({ site }) => {
      const grip = site("sword", "grip");
      const reverse = site("sword", "reverseGrip");
      assert.ok(grip.along[1] > 0.99, `${kind} grip thumb toward blade`);
      assert.ok(reverse.along[1] < -0.99, `${kind} reverse grip thumb toward pommel`);
    });
  }
});

for (const kind of ["longsword", "sabre", "dagger"] as const)
  test(`shaped hilt keeps its span on straight and curved blades (${kind})`, () => {
    const sword = AutoMovieArchetypeSword.part({ kind });
    assertPartDualDetail({ sword });
    const fixture = openPartFixture({ high: AutoMovieArchetypePart.use(sword, { detail: "high" }) });
    try {
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "high" },
          { type: "scene" },
        ),
      );
      const pommel: IAutoMovieModelPart | undefined = scene.parts.find(
        ({ id, name }) =>
          name === "pommel" || id === "pommel" || id === "pommel:pommel" || id.startsWith('["pommel:pommel",'),
      );
      assert.ok(pommel !== undefined && pommel.geometry.type === "mesh");
      const values = Array.from(pommel.geometry.mesh.positions).filter((_, i) => i % 3 === 1);
      const span: number = Math.max(...values) - Math.min(...values);
      const { cap, pommel: pommelRadius } = AutoMovieArchetypeSword.SHAPES[kind];
      assert.ok(Math.abs(span - (cap ?? 2 * pommelRadius)) <= 1e-12);
    } finally {
      fixture.close();
    }
  });
