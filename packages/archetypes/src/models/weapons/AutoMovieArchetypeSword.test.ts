import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMoviePartUse, IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";

import { BLADE_PROP_INPUTS } from "../../executable/cases/internal/BLADE_PROP_INPUTS";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeSword } from "./AutoMovieArchetypeSword";

const compiler = new AutoMovieCompiler({ capacity: 32 * 1024 * 1024 });
afterAll(() => compiler.close());
const IDENTITY: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

const KINDS: readonly AutoMovieArchetypeSword.Kind[] = [
  "longsword",
  "armingSword",
  "sabre",
  "katana",
  "rapier",
  "dagger",
  "knife",
];

/** Each kind with the read model a declaration without a seed must name. */
const NAMED = {
  ...BLADE_PROP_INPUTS.sword,
  longsword: { ...BLADE_PROP_INPUTS.sword.longsword, model: "crecy" },
  armingSword: { ...BLADE_PROP_INPUTS.sword.armingSword, model: "knight" },
  sabre: { ...BLADE_PROP_INPUTS.sword.sabre, model: "officer" },
} as const;

test.each(KINDS)("ends a %s's point a blade length from the guard and balances it above the guard", (kind): void => {
  const { model } = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeSword.create({ ...NAMED[kind] })));
  const { bladeLength, balance } = model.dimensions;
  const point = model.affordances.find(({ id }) => id === "tip")!.frame.translation;
  assert.ok(Math.abs(AutoMovieGeometryVector3.length(point) - bladeLength!) <= 1e-12);
  const centre = model.properties!.centerOfMass;
  assert.ok(Math.abs(centre.y - balance!) <= 1e-6 && Math.abs(centre.x) <= 1e-9);
});

// Albion Swords' pages of the Crecy, Regent, Knight and Poitiers: overall and blade length, balance and
// weight, metres and kilograms.
const { longsword, armingSword } = BLADE_PROP_INPUTS.sword;
test.each([
  [{ ...longsword, model: "crecy" }, 1.137, 0.9, 0.1016, 1.39],
  [{ ...longsword, model: "regent" }, 1.22, 0.94, 0.13, 1.59],
  [{ ...armingSword, model: "knight" }, 0.968, 0.8, 0.1143, 1.2],
  [{ ...armingSword, model: "poitiers" }, 0.9477, 0.7779, 0.0857, 1.19],
] as const)("has its maker's sizes: $model", (params, length, blade, balance, mass): void => {
  const { reader, model } = prepareArchetype(AutoMovieArchetypeSword.create(params), { tables: ["extent"], sites: [] });
  const { mass: weight, centerOfMass } = model.properties!;
  for (const [name, size, figure] of [
    ["length", archetypeExtent(reader, "y").size, length],
    ["blade", archetypeExtent(reader, "y", ["blade"]).size, blade],
    ["balance", centerOfMass.y, balance],
    ["mass", weight, mass],
  ] as const)
    assert.ok(Math.abs(size - figure) <= 1e-6, `${name}: ${size} is not ${figure}`);
});

/** Swords of an author's own sizes, which none of the read models has. */
const OWN = {
  longsword: { bladeLength: 0.95, bladeWidth: 0.048, hiltLength: 0.28, balance: 0.09, mass: 1.7 },
  armingSword: { bladeLength: 0.7, bladeWidth: 0.05, hiltLength: 0.17, balance: 0.1, mass: 1.05 },
  sabre: { mass: 1.1 },
} as const;

test("builds a sword of its author's own sizes in the kinds that have read models", (): void => {
  for (const params of [
    { ...BLADE_PROP_INPUTS.sword.longsword, model: "specimen", ...OWN.longsword },
    { ...BLADE_PROP_INPUTS.sword.armingSword, model: "specimen", ...OWN.armingSword },
    { ...BLADE_PROP_INPUTS.sword.sabre, model: "specimen", ...OWN.sabre },
  ] as const) {
    const { model } = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeSword.create({ ...params })),
    );
    for (const [dimension, size] of Object.entries(OWN[params.kind]))
      assert.equal(model.dimensions[dimension], size, `${params.kind} ${dimension}`);
    assert.ok(Math.abs(model.properties!.mass - params.mass) <= 1e-9, params.kind);
  }
});

test("edges a curved blade on the outside of its curve", (): void => {
  for (const kind of ["sabre", "katana"] as const) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeSword.create({
          ...NAMED[kind],
        }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["site"], sites: ["edge"] }),
    );
    const point: number = publication.model.affordances.find(
      (site) => site.id === "tip",
    )!.frame.translation.z;
    const edge = requireArchetypeFixture(
      reader.read({
        type: "site",
        id: "edge",
        state: {},
        placement: IDENTITY,
      }),
    ).frame.translation;
    assert.ok(
      point < 0 && edge.z > point / 2,
      `${kind}: point ${point}, edge ${edge.z}`,
    );
  }
});

test("lays a fuller along the blade and keeps the balance and the mass", (): void => {
  for (const kind of ["longsword", "sabre"] as const) {
    const { model } = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeSword.create({
          ...NAMED[kind],
          build: {
            fuller: { place: -0.05, width: 0.35, depth: 0.5, full: 0.6, ends: 0.75 },
          },
        }),
      ),
    );
    const { mass, centerOfMass } = model.properties!;
    assert.ok(Math.abs(mass - model.dimensions.mass!) <= 1e-9, kind);
    assert.ok(Math.abs(centerOfMass.y - model.dimensions.balance!) <= 1e-6, kind);
  }
});

test("names a fuller that its blade has no room for", (): void => {
  const fuller = { place: 0, width: 0.4, depth: 0.5, full: 0.6, ends: 0.75 };
  for (const [change, reason] of [
    [{ place: 0.3, width: 0.5 }, "The fuller lies between the edge and the back."],
    [{ ends: 0.6 }, "The fuller runs out behind the place up to which it keeps its depth."],
    [{ depth: 1 }, "The fullers of both flats leave a web between them."],
  ] as const) {
    const built = compiler.model.compile(
      AutoMovieArchetypeSword.create({
        ...NAMED.longsword,
        build: { fuller: { ...fuller, ...change } },
      }),
    );
    assert.ok(JSON.stringify(built).includes(reason), reason);
  }
});

test("turns a reverse grip end for end", (): void => {
  for (const kind of ["dagger", "knife"] as const) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeSword.create({
          ...BLADE_PROP_INPUTS.sword[kind],
        }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, {
        tables: ["site"],
        sites: ["grip", "reverseGrip"],
      }),
    );
    const middle: number = publication.model.affordances.find(
      (site) => site.id === "grip",
    )!.frame.translation.y;
    const gripEnd = requireArchetypeFixture(
      reader.read({
        type: "site",
        id: "grip",
        u: 1,
        state: {},
        placement: IDENTITY,
      }),
    ).frame.translation.y;
    const reverseEnd = requireArchetypeFixture(
      reader.read({
        type: "site",
        id: "reverseGrip",
        u: 1,
        state: {},
        placement: IDENTITY,
      }),
    ).frame.translation.y;
    assert.ok(gripEnd > middle, `${kind} grip`);
    assert.ok(reverseEnd < middle, `${kind} reverse grip`);
  }
});

for (const [kind, seed] of [
  ["longsword", 2],
  ["sabre", 2],
  ["dagger", 5],
] as const)
  test(`shaped hilt keeps its span on straight and curved blades (${kind})`, () => {
    const params = BLADE_PROP_INPUTS.sword[kind];
    const low = AutoMovieArchetypeSword.create({ ...params, detail: "low" }, seed);
    assert.deepEqual(low, AutoMovieArchetypeSword.create(params, seed));
    const high = AutoMovieArchetypeSword.create({ ...params, detail: "high" }, seed);
    assertArchetypeDetail(low, high);
    const { parts } = prepareArchetype(high).model;
    const geometry = parts.find(({ id }) => id === "pommel")!.geometry;
    assert.ok(geometry.type === "mesh");
    const values = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === 1);
    const span: number = Math.max(...values) - Math.min(...values);
    const { cap, pommel } = AutoMovieArchetypeSword.SHAPES[kind];
    assert.ok(Math.abs(span - (cap ?? 2 * pommel)) <= 1e-12);
  });

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("sword-part", root)));
  const make = (params?: AutoMovieArchetypeSword.IPartParams): IAutoMoviePartUse =>
    A.use(AutoMovieArchetypeSword.part(params));
  try {
    requireArchetypeFixture(session.add(A.model("sword-part", make())));
    assert.equal(changes(make()), false);
    for (const next of [
      () => make({ kind: "longsword", totalKg: 1.5 }),
      () => make({ kind: "sabre" }),
      () => make({ kind: "dagger" }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});
