import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { BUILDING_INPUTS } from "../../../executable/cases/internal/BUILDING_INPUTS";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeHandhold } from "./AutoMovieArchetypeHandhold";

const INCH: number = AutoMovieArchetypeUnits.INCH;

const LOCATION = {
  file: "src/models/architecture/structure/AutoMovieArchetypeHandhold.test.ts",
  line: 15,
  column: 1,
} as const;

test("draws the pole across 49 CFR 38.29's diameters of 1.25 to 1.5 in", (): void => {
  assert.deepEqual(
    archetypeBandSweep([
      {
        name: "pole diameter",
        measure: (seed: number): number => {
          const publication = requireArchetypeFixture(
            compiler.model.compile(
              AutoMovieArchetypeHandhold.create(
                { location: LOCATION, ...BUILDING_INPUTS.pole },
                seed,
              ),
            ),
          );
          const reader = requireArchetypeFixture(
            compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
          );
          return archetypeExtent(reader, "x").size;
        },
        minimum: 1.25 * INCH,
        maximum: 1.5 * INCH,
        source: "49 CFR 38.29",
      },
    ]),
    [],
  );
});

test("draws HAPPICH strap drops and masses and refuses cross-kind or missing authored inputs", (): void => {
  const strap = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeHandhold.create(
        {
          location: LOCATION,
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

  // Pole requires authored mass and refuses strap-only inputs.
  const noPoleMass = compiler.model.compile(
    AutoMovieArchetypeHandhold.create({ location: LOCATION, kind: "pole" }, 3),
  );
  assert.equal(noPoleMass.success, false);
  assert.ok(noPoleMass.errors.some((error) => error.segments.at(-1) === "mass"));

  const poleRun = compiler.model.compile(
    AutoMovieArchetypeHandhold.create(
      { location: LOCATION, ...BUILDING_INPUTS.pole, run: 0.4 },
      3,
    ),
  );
  assert.equal(poleRun.success, false);
  assert.ok(poleRun.errors.some((error) => error.segments.at(-1) === "run"));

  // Strap requires authored run and tape and refuses an authored mass override.
  const noStrapTape = compiler.model.compile(
    AutoMovieArchetypeHandhold.create(
      { location: LOCATION, kind: "strap", run: 0.4 },
      3,
    ),
  );
  assert.equal(noStrapTape.success, false);
  assert.ok(noStrapTape.errors.some((error) => error.segments.at(-1) === "tape"));

  const strapMass = compiler.model.compile(
    AutoMovieArchetypeHandhold.create(
      { location: LOCATION, ...BUILDING_INPUTS.strap, mass: 0.5 },
      3,
    ),
  );
  assert.equal(strapMass.success, false);
  assert.ok(strapMass.errors.some((error) => error.segments.at(-1) === "mass"));
});
