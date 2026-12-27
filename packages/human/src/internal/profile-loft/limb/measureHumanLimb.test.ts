import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { measureHumanLimb } from "./measureHumanLimb";

test("widening the neck base cannot change the relief over the pelvis or ribs", (): void => {
  const mark = { height: 1, direction: 0, width: 30, above: 1, below: 1 };
  const form: IHumanLimbForm = {
    hip: HUMAN_TRUNK_FORM.hip,
    reach: HUMAN_TRUNK_FORM.reach,
    stations: (["hipCircumference", "waistCircumference", "underbustCircumference", "neckBaseCircumference"] as const)
      .map((tape, place) => ({ place, girth: { [tape]: 1 }, ratio: 1, square: 0, side: 0, front: 0 })),
    swellings: { pelvis: { ...mark, place: 0.6 }, ribs: { ...mark, place: 1.6 }, collar: { ...mark, place: 2.6 } },
  };
  const body = { hipCircumference: 925, waistCircumference: 680, underbustCircumference: 765 };
  const usual = measureHumanLimb(form, { ...body, neckBaseCircumference: 340 });
  const broad = measureHumanLimb(form, { ...body, neckBaseCircumference: 380 });
  for (const name of ["pelvis", "ribs"])
    assert.equal(broad.swellings[name], usual.swellings[name], name);
  assert.ok(broad.swellings.collar! > usual.swellings.collar!);
});

test("relief between trunk tapes stays between their radii even under a short neck", (): void => {
  const station = (place: number, girth: number): IHumanLimbForm.IStation => ({
    place, girth: { neckCircumference: girth }, ratio: 1, square: 0, side: 0, front: 0,
  });
  // A level chest followed by a steep shoulder. Sample the radius directly,
  // without the attenuation of a particular muscle or the fat above it.
  const form: IHumanLimbForm = {
    ...HUMAN_TRUNK_FORM,
    stations: [station(2, 2), station(3, 2), station(3.05, 1)],
    breast: undefined,
    swellings: { chest: { place: 2.5, height: 1, direction: 0, width: 30, above: 1, below: 1 } },
  };
  const girth: number = 350;
  const { swellings } = measureHumanLimb(form, { neckCircumference: girth });
  assert.equal(swellings.chest, girth / Math.PI);
});

test.each([["trunk", HUMAN_TRUNK_FORM], ["leg", HUMAN_LEG_FORM], ["arm", HUMAN_ARM_FORM]] as const)(
  "more fat of the same girth hides bone and muscle of the %s and deepens its folds", (_, form) => {
    const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(F1_PARAMETERS);
    const [lean, full] = [0, 10].map((more) =>
      measureHumanLimb(form, { ...body, bodyFatPercentage: body.bodyFatPercentage + more }).swellings);
    for (const [name, { tissue }] of Object.entries(form.swellings)) {
      const change: number = Math.abs(full![name]!) - Math.abs(lean![name]!);
      assert.ok(tissue === "bone" || tissue === "muscle" ? change < 0 : change > 0, `${name} by ${change}`);
    }
  },
);
