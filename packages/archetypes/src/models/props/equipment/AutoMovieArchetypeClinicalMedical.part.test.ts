import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeClinicalMedical as Clinical } from "./AutoMovieArchetypeClinicalMedical";

test.each(Clinical.CHOICES.kind)(
  "stands a %s on height zero at its reference mass with working controls",
  (kind) => {
    const part = Clinical.part({ kind } as Clinical.IPartParams);
    assertObjectPart(part, {
      kg: Clinical.REFERENCE[kind].mass,
      tolerance: 2e-3,
    });
  },
);

test("supports limp stethoscope tube, syringe plunger travel, thermometer button, and sagging stretcher", () => {
  const limpSteth = Clinical.part({
    kind: "stethoscope",
    tube: { stretch: 1e4, bend: 1e-2, twist: 1e-2, damping: 0.1, source: "rubber tube" },
  });
  assertObjectPart(limpSteth, { kg: Clinical.REFERENCE.stethoscope.mass, tolerance: 2e-3 });
  assert.deepEqual(
    Object.keys(limpSteth.sites!).sort(),
    ["chestGrip", "chestpiece", "leftEarpiece", "neckDrape", "rightEarpiece", "tubeRoot"],
  );

  const sagStretcher = Clinical.part({ kind: "stretcher", sag: 0.04 });
  assertObjectPart(sagStretcher, { kg: Clinical.REFERENCE.stretcher.mass, tolerance: 2e-3 });
  assert.deepEqual(
    Object.keys(sagStretcher.sites!).sort(),
    ["leftFootGrip", "leftHeadGrip", "rightFootGrip", "rightHeadGrip", "top"],
  );

  return readObjects(
    {
      syringe: Clinical.part({ kind: "syringe" }),
      thermometer: Clinical.part({ kind: "medicalThermometer" }),
    },
    ({ site }) => {
      const restPlunger = site("syringe", "plungerPad").at;
      const drawnPlunger = site("syringe", "plungerPad", {
        plunger: Clinical.REFERENCE.syringe.stroke,
      }).at;
      assertTriple(
        drawnPlunger,
        [restPlunger[0] - Clinical.REFERENCE.syringe.stroke, restPlunger[1], restPlunger[2]],
        "plunger drawn back along -X",
      );

      const restBtn = site("thermometer", "buttonPad").at;
      const pressedBtn = site("thermometer", "buttonPad", {
        button: Clinical.REFERENCE.medicalThermometer.travel,
      }).at;
      assertTriple(
        pressedBtn,
        [restBtn[0], restBtn[1] - Clinical.REFERENCE.medicalThermometer.travel, restBtn[2]],
        "thermometer button pressed",
      );
    },
  );
});
