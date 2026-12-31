import assert from "node:assert/strict";
import { test } from "vitest";

import { CARE_INPUTS } from "../../executable/cases/internal/CARE_INPUTS";
import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { AutoMovieArchetypeSqueezeTube } from "../../models/props/container/AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeLipstick } from "../../models/props/equipment/AutoMovieArchetypeLipstick";
import { AutoMovieArchetypeToothbrush } from "../../models/props/equipment/AutoMovieArchetypeToothbrush";
import { AutoMovieArchetypeComb } from "../../models/props/household/AutoMovieArchetypeComb";
import { AutoMovieArchetypeTissue } from "../../models/props/household/AutoMovieArchetypeTissue";
import { AutoMovieArchetypeShavingRazor } from "../../models/props/tool/AutoMovieArchetypeShavingRazor";

const MADE = {
  tissue: AutoMovieArchetypeTissue.create({ ...CARE_INPUTS.tissue }, 1),
  comb: AutoMovieArchetypeComb.create({ ...CARE_INPUTS.comb }, 1),
  toothbrush: AutoMovieArchetypeToothbrush.create({ ...CARE_INPUTS.toothbrush }, 1),
  tube: AutoMovieArchetypeSqueezeTube.create({ ...CARE_INPUTS.tube }, 1),
  razor: AutoMovieArchetypeShavingRazor.create({ ...CARE_INPUTS.razor }, 1),
  lipstick: AutoMovieArchetypeLipstick.create({ ...CARE_INPUTS.lipstick }, 1),
} as const;

/** The model with one of its stated sizes replaced reports that size. */
function reports(kind: keyof typeof MADE, field: string, value: number | undefined): void {
  const declaration = MADE[kind];
  const invalid = archetypeFamilyCompiler.model.compile({
    ...declaration,
    draw: { ...declaration.draw, fixed: { ...declaration.draw.fixed, [field]: value } },
  });
  assert.ok(requireDrawnFaults(invalid).some(({ segments }) => segments.includes(field)), `${kind}.${field}`);
}

test("reports each missing or nonpositive measured span independently", () => {
  for (const kind of Object.keys(MADE) as (keyof typeof MADE)[])
    for (const field of Object.keys(CARE_INPUTS[kind]))
      if (field !== "kind") for (const value of [undefined, 0]) reports(kind, field, value);
});

test("reports a lipstick case of a negative size", () => {
  for (const field of ["width", "caseLength"]) reports("lipstick", field, -0.02);
});
