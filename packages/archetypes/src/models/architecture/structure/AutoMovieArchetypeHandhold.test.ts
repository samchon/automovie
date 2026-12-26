import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { BUILDING_INPUTS } from "../../../executable/cases/internal/BUILDING_INPUTS";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeHandhold } from "./AutoMovieArchetypeHandhold";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const INCH: number = AutoMovieArchetypeUnits.INCH;

afterAll(() => compiler.close());

test("draws the pole across 49 CFR 38.29's diameters of 1.25 to 1.5 in", (): void => {
  assert.deepEqual(
    archetypeBandSweep.verify(
      [
        {
          name: "pole diameter",
          minimum: 1.25 * INCH,
          maximum: 1.5 * INCH,
          source: "49 CFR 38.29",
          drawn: (d): number => d.diameter!,
          measure: (diameter: number): number => diameter,
        },
      ],
      {
        draw: (seed: number) =>
          requireArchetypeFixture(
            compiler.model.product(
              AutoMovieArchetypeHandhold.create(
                { ...BUILDING_INPUTS.pole },
                seed,
              ),
              { type: "dimensions" },
            ),
          ),
        produce: (seed: number): number => {
          const publication = requireArchetypeFixture(
            compiler.model.compile(
              AutoMovieArchetypeHandhold.create(
                { ...BUILDING_INPUTS.pole },
                seed,
              ),
            ),
          );
          const reader = requireArchetypeFixture(
            compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
          );
          return archetypeExtent(reader, "x").size;
        },
      },
    ),
    [],
  );
});

test("draws HAPPICH strap drops and masses and reports cross-kind or missing authored inputs", (): void => {
  const strap = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeHandhold.create(
        {
          ...BUILDING_INPUTS.strap,
          strap: "673 mm, 135 g",
        },
        3,
      ),
    ),
  ).model;
  const rail = strap.affordances.find(({ id }) => id === "rail");
  const grip = strap.affordances.find(({ id }) => id === "strap");
  assert.ok(rail && grip);
  assert.ok(Math.abs(rail.frame.translation.y - grip.frame.translation.y - 0.673) <= 1e-12);
  assert.ok(Math.abs(strap.properties!.mass - 0.135) <= 1e-12);

  // Pole requires authored mass and reports strap-only inputs.
  const noPoleMass = compiler.model.compile(
    AutoMovieArchetypeHandhold.create({ kind: "pole" }, 3),
  );
  const noPoleMassFaults = requireDrawnFaults(noPoleMass);
  assert.ok(noPoleMassFaults.some((error) => error.segments.at(-1) === "mass"));

  const poleRun = compiler.model.compile(
    AutoMovieArchetypeHandhold.create(
      { ...BUILDING_INPUTS.pole, run: 0.4 },
      3,
    ),
  );
  const poleRunFaults = requireDrawnFaults(poleRun);
  assert.ok(poleRunFaults.some((error) => error.segments.at(-1) === "run"));

  // Strap requires authored run and tape and reports an authored mass override.
  const noStrapTape = compiler.model.compile(
    AutoMovieArchetypeHandhold.create(
      { kind: "strap", run: 0.4 },
      3,
    ),
  );
  const noStrapTapeFaults = requireDrawnFaults(noStrapTape);
  assert.ok(noStrapTapeFaults.some((error) => error.segments.at(-1) === "tape"));

  const strapMass = compiler.model.compile(
    AutoMovieArchetypeHandhold.create(
      { ...BUILDING_INPUTS.strap, mass: 0.5 },
      3,
    ),
  );
  const strapMassFaults = requireDrawnFaults(strapMass);
  assert.ok(strapMassFaults.some((error) => error.segments.at(-1) === "mass"));
});
