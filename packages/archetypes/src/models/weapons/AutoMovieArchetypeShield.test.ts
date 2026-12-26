import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { BLADE_PROP_INPUTS } from "../../executable/cases/internal/BLADE_PROP_INPUTS";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeShield } from "./AutoMovieArchetypeShield";

const compiler = new AutoMovieCompiler({ capacity: 32 * 1024 * 1024 });
afterAll(() => compiler.close());
const KINDS: readonly AutoMovieArchetypeShield.Kind[] = [
  "buckler",
  "round",
  "strapped",
];

test("sets a centre grip against the board's back and a strapped one a hand's room off it", (): void => {
  const room = AutoMovieArchetypeShield.REFERENCE.strapped.gripRoom!;
  for (const kind of KINDS) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeShield.create(
          { ...BLADE_PROP_INPUTS.shield[kind] },
          1,
        ),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    assert.ok(
      Math.abs(
        archetypeExtent(reader, "z", ["grip"]).high +
          (kind === "strapped" ? room : 0) -
          archetypeExtent(reader, "z", ["board"]).low,
      ) <= 1e-12,
      kind,
    );
  }
});

test("slings the shield from behind its backmost grip or strap", (): void => {
  for (const kind of KINDS) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeShield.create(
          { ...BLADE_PROP_INPUTS.shield[kind] },
          4,
        ),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const slung = publication.model.affordances.find(
      (site) => site.id === "slung",
    )!;
    assert.ok(
      slung.frame.translation.z <= archetypeExtent(reader, "z").low + 1e-12,
      kind,
    );
  }
});

test("draws catalogued bucklers inside their cited diameters and weights over 200 seeds", (): void => {
  const { INCH, OUNCE, POUND } = AutoMovieArchetypeUnits;
  assert.deepEqual(
    archetypeBandSweep.verify(
      [
        {
          name: "buckler diameter",
          minimum: 17.5 * INCH,
          maximum: 20.75 * INCH,
          source: "Wallace Collection A315, A316",
          drawn: (d): number => d.diameter!,
          measure: ({ reader }): number =>
            archetypeExtent(reader, "y", ["board"]).size,
          tolerance: 1e-6,
        },
        {
          name: "buckler mass",
          minimum: 3 * POUND + 7 * OUNCE,
          maximum: 3 * POUND + 13 * OUNCE,
          source: "Wallace Collection A315, A316",
          drawn: (d): number => d.mass!,
          measure: ({ publication }): number =>
            publication.model.properties!.mass,
          tolerance: 1e-6,
        },
      ],
      {
        draw: (seed: number) =>
          requireArchetypeFixture(
            compiler.model.product(
              AutoMovieArchetypeShield.create(
                { kind: "buckler" },
                seed,
              ),
              { type: "dimensions" },
            ),
          ),
        produce: (seed: number) => {
          const publication = requireArchetypeFixture(
            compiler.model.compile(
              AutoMovieArchetypeShield.create(
                { kind: "buckler" },
                seed,
              ),
            ),
          );
          const reader = requireArchetypeFixture(
            compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
          );
          return { publication, reader };
        },
      },
    ),
    [],
  );
});

for (const [kind, seed] of [
  ["buckler", 1],
  ["round", 4],
  ["strapped", 5],
] as const)
  test(`contoured bar spans the hand hole or the grip posts (${kind})`, () => {
    const params = BLADE_PROP_INPUTS.shield[kind];
    const low = AutoMovieArchetypeShield.create({ ...params, detail: "low" }, seed);
    assert.deepEqual(low, AutoMovieArchetypeShield.create(params, seed));
    const high = AutoMovieArchetypeShield.create({ ...params, detail: "high" }, seed);
    assertArchetypeDetail(low, high);
    const { dimensions, parts } = prepareArchetype(high).model;
    const geometry = parts.find(({ id }) => id === "grip")!.geometry;
    assert.ok(geometry.type === "mesh");
    const values = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === 1);
    const span: number = Math.max(...values) - Math.min(...values);
    assert.ok(Math.abs(span - (dimensions.gripLength!)) <= 1e-12);
  });
