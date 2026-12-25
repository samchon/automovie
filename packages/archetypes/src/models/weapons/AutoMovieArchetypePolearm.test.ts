import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { BLADE_PROP_INPUTS } from "../../executable/cases/internal/BLADE_PROP_INPUTS";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypePolearm } from "./AutoMovieArchetypePolearm";

const compiler = new AutoMovieCompiler({ capacity: 32 * 1024 * 1024 });
afterAll(() => compiler.close());
test("brings a lance's tip to the Pattern 1894's overall 2.76 m whatever head length is authored", (): void => {
  for (const headLength of [0.207, 0.24, 0.277]) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePolearm.create(
          {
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
  assert.deepEqual(
    archetypeBandSweep.verify(
      [
        {
          name: "spear head",
          minimum: 0.362,
          maximum: 0.54,
          source: "catalogued spearheads",
          drawn: (d): number => d.headLength!,
          measure: ({ reader }): number =>
            archetypeExtent(reader, "y", ["head", "socket"]).size,
          tolerance: 1e-6,
        },
        {
          name: "spear mass",
          minimum: 1.8144,
          maximum: 2.5798,
          source: "published spear mass",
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
              AutoMovieArchetypePolearm.create(
                { ...BLADE_PROP_INPUTS.polearm.spear },
                seed,
              ),
              { type: "dimensions" },
            ),
          ),
        produce: (seed: number) => {
          const publication = requireArchetypeFixture(
            compiler.model.compile(
              AutoMovieArchetypePolearm.create(
                { ...BLADE_PROP_INPUTS.polearm.spear },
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
