import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieArchetypeSqueezeTube } from "../container/AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeComb } from "../household/AutoMovieArchetypeComb";
import { AutoMovieArchetypeTissue } from "../household/AutoMovieArchetypeTissue";
import { AutoMovieArchetypeShavingRazor } from "../tool/AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeCareItem } from "./AutoMovieArchetypeCareItem";
import { AutoMovieArchetypeLipstick } from "./AutoMovieArchetypeLipstick";
import { AutoMovieArchetypeToothbrush } from "./AutoMovieArchetypeToothbrush";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeCareItem.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  tissue: (seed) => AutoMovieArchetypeTissue.create({ ...CARE_INPUTS.tissue }, seed),
  comb: (seed) => AutoMovieArchetypeComb.create({ ...CARE_INPUTS.comb }, seed),
  toothbrush: (seed) => AutoMovieArchetypeToothbrush.create({ ...CARE_INPUTS.toothbrush }, seed),
  tube: (seed) => AutoMovieArchetypeSqueezeTube.create({ ...CARE_INPUTS.tube }, seed),
  razor: (seed) => AutoMovieArchetypeShavingRazor.create({ ...CARE_INPUTS.razor }, seed),
  lipstick: (seed) => AutoMovieArchetypeLipstick.create({ ...CARE_INPUTS.lipstick }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeCareItem.KINDS,
      (kind, seed) => AutoMovieArchetypeCareItem.create({ ...CARE_INPUTS[kind] }, seed),
      OWN,
    ),
    [],
  );
});

test("reports each missing or nonpositive measured span independently", () => {
  for (const kind of AutoMovieArchetypeCareItem.KINDS) {
    const declaration = OWN[kind](1);
    for (const field of Object.keys(CARE_INPUTS[kind])) {
      if (field === "kind") continue;
      for (const value of [undefined, 0]) {
        const invalid = compiler.model.compile({
          ...declaration,
          draw: { ...declaration.draw, fixed: { ...declaration.draw.fixed, [field]: value } },
        });
        assert.ok(requireDrawnFaults(invalid).some(({ segments }) => segments.includes(field)), kind + "." + field);
      }
    }
  }
});

test("reports a case twice the recorded lipstick maximum", () => {
  for (const field of ["width", "caseLength"] as const) {
    const declaration = OWN.lipstick(1);
    const maximum = AutoMovieArchetypeCareItem.BANDS.lipstick[field]!.maximum;
    const invalid = compiler.model.compile({
      ...declaration,
      draw: { ...declaration.draw, fixed: { ...declaration.draw.fixed, [field]: maximum * 2 } },
    });
    assert.ok(requireDrawnFaults(invalid).some(({ segments }) => segments.includes(field)), field);
  }
});
