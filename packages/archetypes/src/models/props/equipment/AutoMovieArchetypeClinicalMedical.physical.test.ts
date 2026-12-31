import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeClinicalMedical } from "./AutoMovieArchetypeClinicalMedical";

/** Read the physical member that changes, independently of its drawing and site probes. */
function physicalMember(
  part: IAutoMoviePartAssembly,
  detail: "low" | "high",
  mass: "kept" | "volume",
) {
  const model = AutoMovieArchetypePart.model("instrument", AutoMovieArchetypePart.use(part, { detail }));
  const forms = requireArchetypeFixture(archetypeFamilyCompiler.model.product(model, { type: "forms" }));
  assert.equal(forms.length, 1);
  const { form } = forms[0]!;
  assert.equal(form.mass, mass);
  assert.deepEqual(form.rows.map(({ at }) => at), [0, 1]);
  assert.ok(form.replace.length > 0);
  return (control: number) => {
    const result = AutoMovieGeometryModel.evaluateRigForm(form, control);
    assert.ok(result.success, JSON.stringify(result.errors));
    assert.ok(result.solids.length > 0);
    assert.ok(result.mass !== null && result.mass > 0);
    assert.ok(result.massPart);
    assertNear(result.massPart.mass, result.mass, "integrated mass");
    return { mass: result.mass, volume: result.volume };
  };
}

for (const detail of ["low", "high"] as const) {
  test(`the ${detail} bandage loses only the mass of the paid annulus and keeps its last layer`, () => {
    const roll = AutoMovieArchetypeClinicalMedical.part({
      kind: "bandageRoll", diameter: 0.045, coreDiameter: 0.01,
      width: 0.05, tailLength: 0.05, tailThickness: 0.0008,
    });
    const winding = physicalMember(roll, detail, "volume");
    const full = winding(0);
    readPart(roll, (reader) => {
      for (const unwound of [0, 0.25, 0.5, 0.75, 1, 0]) {
        const value = reader.follows("thinning", "unwound", unwound);
        const remaining = winding(value);
        // The 5 mm bore contributes no cloth. A radial depth of 0.875 mm remains at full payout.
        const fraction = unwound === 1
          ? (5.875 ** 2 - 5 ** 2) / (22.5 ** 2 - 5 ** 2)
          : 1 - unwound;
        assertNear(remaining.mass / full.mass, fraction, "cloth mass");
        assertNear(remaining.volume / full.volume, fraction, "cloth volume");
      }
    });
  });

  test(`the ${detail} stretcher preserves canvas volume and mass throughout its drop`, () => {
    const cot = AutoMovieArchetypeClinicalMedical.part({ kind: "stretcher", thickness: 0.008, sag: 0.04 });
    const canvas = physicalMember(cot, detail, "kept");
    const rest = canvas(0);
    for (const load of [0, 0.25, 0.5, 0.75, 1, 0]) {
      const slung = canvas(load);
      assertNear(slung.volume, 0.00836, "canvas volume");
      assertNear(slung.mass, rest.mass, "canvas mass");
    }
  });
}
