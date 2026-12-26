import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { BLADE_PROP_INPUTS } from "../../executable/cases/internal/BLADE_PROP_INPUTS";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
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

test("ends the point a blade length from the guard, curved or straight", (): void => {
  for (const kind of KINDS) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeSword.create(
          { ...BLADE_PROP_INPUTS.sword[kind] },
          2,
        ),
      ),
    );
    const length: number | undefined = publication.model.dimensions.bladeLength;
    assert.ok(length !== undefined);
    const point = publication.model.affordances.find(
      (site) => site.id === "tip",
    )!;
    assert.ok(
      Math.abs(AutoMovieGeometryVector3.length(point.frame.translation) - length) <=
        1e-12,
      kind,
    );
  }
});

/** Albion Swords' published figures for two longswords and two single-hand swords. */
const ALBION: string = "Albion Swords: Crecy, Regent, Knight, Poitiers";

/** The blade, from the guard out, and the hilt. */
const BLADE: string[] = ["blade"];
const HILT: string[] = ["guard", "grip", "pommel"];

test("keeps catalogued swords inside their cited dimensions over 200 seeds", (): void => {
  type Drawn = Record<"longsword" | "armingSword" | "sabre", Readonly<Partial<Record<string, number>>>>;
  type BuiltSword = {
    readonly publication: IAutoMovieModelPublication;
    readonly reader: IAutoMovieModelReader;
  };
  type Produced = Record<"longsword" | "armingSword" | "sabre", () => BuiltSword>;
  const compileKind = (kind: "longsword" | "armingSword" | "sabre", seed: number): BuiltSword => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeSword.create(
          { ...BLADE_PROP_INPUTS.sword[kind] },
          seed,
        ),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    return { publication, reader };
  };
  const drawKind = (kind: "longsword" | "armingSword" | "sabre", seed: number) =>
    requireArchetypeFixture(
      compiler.model.product(
        AutoMovieArchetypeSword.create(
          { ...BLADE_PROP_INPUTS.sword[kind] },
          seed,
        ),
        { type: "dimensions" },
      ),
    );
  const row = (
    name: string,
    minimum: number,
    maximum: number,
    source: string,
    drawn: (d: Drawn) => number,
    measure: (p: Produced) => number,
  ): archetypeBandSweep.IVerifyRow<Drawn, Produced> => ({
    name,
    minimum,
    maximum,
    source,
    drawn,
    measure,
    tolerance: 1e-6,
  });
  assert.deepEqual(
    archetypeBandSweep.verify(
      [
        row(
          "longsword length",
          1.137,
          1.22,
          ALBION,
          (d) => d.longsword.bladeLength! + d.longsword.hiltLength!,
          (p) => archetypeExtent(p.longsword().reader, "y").size,
        ),
        row(
          "longsword mass",
          1.39,
          1.59,
          ALBION,
          (d) => d.longsword.mass!,
          (p) => p.longsword().publication.model.properties!.mass,
        ),
        row(
          "longsword balance",
          0.1016,
          0.13,
          ALBION,
          (d) => d.longsword.balance!,
          (p) => p.longsword().publication.model.properties!.centerOfMass.y,
        ),
        row(
          "arming sword blade",
          0.7779,
          0.8,
          ALBION,
          (d) => d.armingSword.bladeLength!,
          (p) => archetypeExtent(p.armingSword().reader, "y", BLADE).size,
        ),
        row(
          "arming sword hilt",
          0.168,
          0.1698,
          ALBION,
          (d) => d.armingSword.hiltLength!,
          (p) => archetypeExtent(p.armingSword().reader, "y", HILT).size,
        ),
        row(
          "arming sword mass",
          1.19,
          1.2,
          ALBION,
          (d) => d.armingSword.mass!,
          (p) => p.armingSword().publication.model.properties!.mass,
        ),
        row(
          "arming sword balance",
          0.0857,
          0.1143,
          ALBION,
          (d) => d.armingSword.balance!,
          (p) => p.armingSword().publication.model.properties!.centerOfMass.y,
        ),
        row(
          "sabre mass",
          0.83,
          0.96,
          "Pattern 1796 light cavalry sabre",
          (d) => d.sabre.mass!,
          (p) => p.sabre().publication.model.properties!.mass,
        ),
      ],
      {
        draw: (seed: number): Drawn => ({
          longsword: drawKind("longsword", seed),
          armingSword: drawKind("armingSword", seed),
          sabre: drawKind("sabre", seed),
        }),
        produce: (seed: number): Produced => {
          const cache: Partial<Record<"longsword" | "armingSword" | "sabre", BuiltSword>> = {};
          const get = (kind: "longsword" | "armingSword" | "sabre"): BuiltSword =>
            (cache[kind] ??= compileKind(kind, seed));
          return {
            longsword: () => get("longsword"),
            armingSword: () => get("armingSword"),
            sabre: () => get("sabre"),
          };
        },
      },
    ),
    [],
  );
});

test("balances every sword at its cited point above the guard", (): void => {
  for (const kind of KINDS)
    for (const seed of [undefined, 3, 8]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeSword.create(
            {
              ...(seed === undefined ? NAMED : BLADE_PROP_INPUTS.sword)[kind],
            },
            seed,
          ),
        ),
      );
      const centre = publication.model.properties!.centerOfMass;
      assert.ok(
        Math.abs(centre.y - publication.model.dimensions.balance!) <= 1e-6 &&
          Math.abs(centre.x) <= 1e-9,
        `${kind}@${seed}`,
      );
    }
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
