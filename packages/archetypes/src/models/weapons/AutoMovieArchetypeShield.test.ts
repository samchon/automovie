import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { BLADE_PROP_INPUTS } from "../../executable/cases/internal/BLADE_PROP_INPUTS";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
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
  const dimensionsOf = (seed: number) =>
    requireArchetypeFixture(
      compiler.model.product(
        AutoMovieArchetypeShield.create(
          { kind: "buckler" },
          seed,
        ),
        { type: "dimensions" },
      ),
    );
  assert.deepEqual(
    archetypeBandSweep.measure(
      [
        {
          name: "buckler diameter",
          minimum: 17.5 * INCH,
          maximum: 20.75 * INCH,
          source: "Wallace Collection A315, A316",
          measure: (d): number => d.diameter!,
          tolerance: 1e-6,
        },
        {
          name: "buckler mass",
          minimum: 3 * POUND + 7 * OUNCE,
          maximum: 3 * POUND + 13 * OUNCE,
          source: "Wallace Collection A315, A316",
          measure: (d): number => d.mass!,
          tolerance: 1e-6,
        },
      ],
      dimensionsOf,
    ),
    [],
  );
  for (const seed of [0, 1, 2]) {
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
    const d = dimensionsOf(seed);
    assert.ok(
      Math.abs(archetypeExtent(reader, "y", ["board"]).size - d.diameter!) <= 1e-6,
      `seed ${seed} diameter`,
    );
    assert.ok(
      Math.abs(publication.model.properties!.mass - d.mass!) <= 1e-6,
      `seed ${seed} mass`,
    );
  }
});
