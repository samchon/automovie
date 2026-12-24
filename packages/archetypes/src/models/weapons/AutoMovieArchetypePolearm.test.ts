import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { BLADE_PROP_INPUTS } from "../../executable/cases/internal/BLADE_PROP_INPUTS";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
import { archetypeDrawOnce } from "../../internal/test/archetypes/archetypeDrawOnce";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypePolearm } from "./AutoMovieArchetypePolearm";

const compiler = new AutoMovieCompiler();
const LOCATION: IAutoMovieCompilerLocation = {
  file: "src/models/weapons/AutoMovieArchetypePolearm.test.ts",
  line: 1,
  column: 1,
};

test("brings a lance's tip to the Pattern 1894's overall 2.76 m whatever head length is authored", (): void => {
  for (const headLength of [0.207, 0.24, 0.277]) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePolearm.create(
          {
            location: LOCATION,
            ...BLADE_PROP_INPUTS.polearm.lance,
            headLength,
          },
          1,
        ),
      ),
    );
    const tip = publication.model.affordances.find((site) => site.id === "tip")!;
    assert.ok(
      Math.abs(tip.frame.translation.y - 2.76) <= 1e-12,
      `${headLength}`,
    );
  }
});

test("grips a lance behind its centre of mass, so its steel head carries the point ahead of the couching hand", (): void => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypePolearm.create({
        location: LOCATION,
        ...BLADE_PROP_INPUTS.polearm.lance,
      }),
    ),
  );
  const grip = publication.model.affordances.find((site) => site.id === "grip")!;
  assert.ok(
    grip.frame.translation.y < publication.model.properties!.centerOfMass.y,
  );
});

test("draws catalogued spearheads inside their cited lengths over 200 seeds", (): void => {
  const spear = archetypeDrawOnce((_kind: "spear", seed: number) => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePolearm.create(
          { location: LOCATION, ...BLADE_PROP_INPUTS.polearm.spear },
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
        name: "spear head",
        minimum: 0.362,
        maximum: 0.54,
        source: "catalogued spearheads",
        measure: (seed: number): number =>
          archetypeExtent(spear("spear", seed).reader, "y", ["head", "socket"])
            .size,
        tolerance: 1e-6,
      },
      {
        name: "spear mass",
        minimum: 1.8144,
        maximum: 2.5798,
        source: "published spear mass",
        measure: (seed: number): number =>
          spear("spear", seed).publication.model.properties!.mass,
        tolerance: 1e-6,
      },
    ]),
    [],
  );
});
