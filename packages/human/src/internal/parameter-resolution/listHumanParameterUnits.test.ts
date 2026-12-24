import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { listHumanParameterLimits } from "./listHumanParameterLimits";
import { listHumanParameterUnits } from "./listHumanParameterUnits";

describe("listHumanParameterUnits", () => {
  test("gives lengths in millimetres, angles in degrees and indices in percent", () => {
    const units: ReturnType<typeof listHumanParameterUnits> = listHumanParameterUnits("head");
    assert.equal(units["face.nose.protrusion"], "millimetre");
    assert.equal(units["face.nose.nostrilAngle"], "degree");
    assert.equal(units.cephalicIndex, "percent");
    assert.equal(units["face.mouth.dentition.palatalIndex"], "ratio");
  });

  test("names the fields as the limits do", () => {
    const units: ReturnType<typeof listHumanParameterUnits> = listHumanParameterUnits("head");
    for (const field of Object.keys(listHumanParameterLimits("head"))) assert.ok(field in units, field);
    assert.equal(listHumanParameterUnits("")["body.anatomy.bodyFatPercentage"], "percent");
  });

  test("leaves out a field that names its own unit", () => {
    assert.equal("skin.oiliness" in listHumanParameterUnits("appearance"), false);
  });
});
