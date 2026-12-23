import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { BLADE_PROP_INPUTS } from "../../executable/cases/internal/BLADE_PROP_INPUTS";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
import { archetypeDrawOnce } from "../../internal/test/archetypes/archetypeDrawOnce";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeShield } from "./AutoMovieArchetypeShield";

const compiler = new AutoMovieCompiler();
const LOCATION: IAutoMovieCompilerLocation = {
  file: "src/models/weapons/AutoMovieArchetypeShield.test.ts",
  line: 1,
  column: 1,
};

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
          { location: LOCATION, ...BLADE_PROP_INPUTS.shield[kind] },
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
          { location: LOCATION, ...BLADE_PROP_INPUTS.shield[kind] },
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
  const buckler = archetypeDrawOnce((_kind: "buckler", seed: number) => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeShield.create(
          { location: LOCATION, kind: "buckler" },
          seed,
        ),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    return { publication, reader };
  });
  assert.deepEqual(
    archetypeBandSweep([
      {
        name: "buckler diameter",
        minimum: 17.5 * INCH,
        maximum: 20.75 * INCH,
        source: "Wallace Collection A315, A316",
        measure: (seed: number): number =>
          archetypeExtent(buckler("buckler", seed).reader, "y", ["board"]).size,
        tolerance: 1e-6,
      },
      {
        name: "buckler mass",
        minimum: 3 * POUND + 7 * OUNCE,
        maximum: 3 * POUND + 13 * OUNCE,
        source: "Wallace Collection A315, A316",
        measure: (seed: number): number =>
          buckler("buckler", seed).publication.model.properties!.mass,
        tolerance: 1e-6,
      },
    ]),
    [],
  );
});
