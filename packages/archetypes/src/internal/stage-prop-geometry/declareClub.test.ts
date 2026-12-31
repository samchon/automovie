import assert from "node:assert/strict";
import { test } from "vitest";

import { SPORT_INPUTS } from "../../executable/cases/internal/SPORT_INPUTS";
import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBaseballBat } from "../../models/sport/equipment/AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";

test("reports the oversize barrel, a handle wider than its barrel and a massless baton", (): void => {
  for (const [declaration, field] of [
    [
      AutoMovieArchetypeBaseballBat.create(
        {
          ...SPORT_INPUTS.baseballBat,
          diameter: 2 * 2.61 * AutoMovieArchetypeUnits.INCH,
        },
        1,
      ),
      "diameter",
    ],
    [
      AutoMovieArchetypeBaseballBat.create(
        { ...SPORT_INPUTS.baseballBat, handleDiameter: 0.07 },
        1,
      ),
      "handleDiameter",
    ],
    [AutoMovieArchetypePracticeBaton.create({ mass: 0 }, 1), "mass"],
  ] as const) {
    const built = archetypeFamilyCompiler.model.compile(declaration);
    const faults = requireDrawnFaults(built);
    assert.ok(faults.some(({ segments }) => segments.includes(field)));
  }
});
