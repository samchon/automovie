import assert from "node:assert/strict";
import { test } from "vitest";

import { ACCESSORY_INPUTS } from "../../executable/cases/internal/ACCESSORY_INPUTS";
import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { AutoMovieArchetypeCigarette } from "../../models/props/equipment/AutoMovieArchetypeCigarette";

test("reports a cigarette whose filter equals or exceeds its length", (): void => {
  const faulty = archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypeCigarette.create({
      ...ACCESSORY_INPUTS.smoking.cigarette,
      filter: ACCESSORY_INPUTS.smoking.cigarette.length,
    }),
  );
  const faults = requireDrawnFaults(faulty);
  assert.ok(faults.some(({ segments }) => segments.includes("filter")));
});
