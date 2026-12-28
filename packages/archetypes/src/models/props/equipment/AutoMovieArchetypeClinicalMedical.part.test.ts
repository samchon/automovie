import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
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

test("lowers a bandage core by the lost radius without an independent settling drive", () => {
  const roll = Clinical.part({
    kind: "bandageRoll", diameter: 0.1, coreDiameter: 0.02, tailThickness: 0.002,
  });
  readObjects({ roll }, ({ site }) => {
    const tail = site("roll", "tailEnd").at;
    for (const unwound of [0, 0.5, 1]) {
      const radius = 0.05 - 0.038 * unwound;
      assertTriple(site("roll", "rollCore", { unwound }).at, [0, 0.002 + radius, 0], "core");
      assertTriple(site("roll", "tailEnd", { unwound }).at, tail, "tail");
    }
  });
  readPart(roll, (reader) => reader.rejectsDrive({ settle: 0.01 }));
});

test("declares the patient contact on the canvas at both ends of its load range", () => {
  const stretcher = Clinical.part({ kind: "stretcher", thickness: 0.008, sag: 0.04 });
  const canvas = stretcher.uses.canvas!.part;
  assert.ok(canvas.type === "leaf");
  assert.equal(stretcher.sites?.top?.use, "canvas");
  assert.deepEqual(canvas.sites?.top?.frame.xyz, [0, 0.008, 0]);
  assert.equal(canvas.form?.control, "load");
  assert.deepEqual(canvas.form?.rows[1]?.sites?.top, [0, -0.032, 0]);
  readObjects({ stretcher }, ({ site }) =>
    assertTriple(site("stretcher", "top").at, [0, 0.123, 0], "unloaded canvas"));
});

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
