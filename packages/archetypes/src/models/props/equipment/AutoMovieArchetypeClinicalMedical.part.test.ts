import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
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
      const radius = Math.max(0.012, Math.sqrt((1 - unwound) * 0.05 ** 2 + unwound * 0.01 ** 2));
      assertTriple(site("roll", "rollCore", { unwound }).at, [0, 0.002 + radius, 0], "core");
      assertTriple(site("roll", "tailEnd", { unwound }).at, tail, "tail");
    }
  });
  readPart(roll, (reader) => reader.rejectsDrive({ settle: 0.01 }, { thinning: 0.5 }));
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

test("rejects a loaded stretcher beneath the ground even when its feet are drawn", () => {
  for (const footHeight of [0.08, { operator: "+" as const, left: 0.04, right: 0.04 }])
    refusePart(Clinical.part({ kind: "stretcher", footHeight, sag: 0.2 }), /loaded canvas stays off the ground/);
  readPart(Clinical.part({ kind: "stretcher", footHeight: 0.18, sag: 0.2 }), (reader) =>
    assert.ok(reader.weigh().mass > 0));
});

test("forwards the bandage area against an independent mounting joint named unwound", () => {
  const roll = Clinical.part({
    kind: "bandageRoll", diameter: 0.045, coreDiameter: 0.01, tailThickness: 0.0008,
  });
  const station = A.assemble({
    base: "deck",
    uses: {
      deck: A.use(A.frame({
        seat: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "support" },
      })),
      kit: A.use(roll),
    },
    joins: { unwound: A.slide(A.ref("deck", "seat"), A.ref("kit", "base"), [0, 0.2]) },
    controls: { lift: { joint: "unwound" }, paidOut: A.ref("kit", "unwound") },
    sites: { centre: A.ref("kit", "rollCore"), end: A.ref("kit", "tailEnd") },
  });
  readObjects({ station }, ({ site }) => {
    for (const lift of [0, 0.1])
      for (const paidOut of [0, 0.5, 1, 0]) {
        const radius = Math.max(0.005875, Math.sqrt(0.0225 ** 2 - paidOut * (0.0225 ** 2 - 0.005 ** 2)));
        const values = { lift, paidOut };
        assertNear(site("station", "centre", values).at[1], lift + 0.0008 + radius, "wound area");
        assertNear(site("station", "end", values).at[1], lift + 0.0004, "tail");
      }
  });
});
