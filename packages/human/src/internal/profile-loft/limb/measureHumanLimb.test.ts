import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { fitHumanLimb } from "./fitHumanLimb";
import { measureHumanLimb } from "./measureHumanLimb";
import { shapeHumanLimb } from "./shapeHumanLimb";
import { spanHumanSkin } from "./spanHumanSkin";
import { tapeHumanSkin } from "./tapeHumanSkin";

test("abdominal cover and rectus thickness act independently at the same waist", () => {
  const body = humanBodyAnatomyResolve(F1_PARAMETERS);
  const read = (rectusAbdominisThickness: number, abdominalSubcutaneousFatThickness: number) =>
    measureHumanLimb(HUMAN_TRUNK_FORM, { ...body, rectusAbdominisThickness, abdominalSubcutaneousFatThickness });
  const thin = read(8, 6);
  const thick = read(14, 6);
  const covered = read(14, 28);
  const low = read(8, 28);
  for (const own of [thick, covered, low]) {
    assert.deepEqual(own.girths, thin.girths);
    assert.deepEqual(own.sections, thin.sections);
    for (const name of ["buttock", "spinalFurrow", "clavicle"])
      assert.equal(own.swellings[name], thin.swellings[name]);
  }
  for (const name of ["rectusLower", "rectus", "rectusUpper"]) {
    assert.ok(thick.swellings[name]! > thin.swellings[name]!);
    assert.ok(covered.swellings[name]! > low.swellings[name]!);
    assert.ok(covered.swellings[name]! < thick.swellings[name]!);
  }
  for (const name of ["belly", "flank"]) {
    assert.equal(thick.swellings[name], thin.swellings[name]);
    assert.ok(covered.swellings[name]! > thick.swellings[name]!);
  }
  // Subtract two skins on the same cage. The muscle alone has two
  // upper bellies and continues below the navel on both sides.
  const skin = (measures: typeof thin) => shapeHumanLimb(HUMAN_TRUNK_FORM,
    measures.girths.map((girth) => girth / (2 * Math.PI)), measures.swellings);
  const strong = skin(thick);
  const slight = skin(thin);
  const { rectus, rectusLower, rectusUpper } = HUMAN_TRUNK_FORM.swellings;
  const intersection = rectus!.place + rectus!.below;
  for (const turn of [68.4, 111.6]) {
    const delta = (place: number) => strong.radius(place, turn) - slight.radius(place, turn);
    assert.ok(delta(rectusLower!.place) > 0);
    assert.ok(delta(rectus!.place) > delta(intersection));
    assert.ok(delta(rectusUpper!.place) > delta(intersection));
    assert.ok(delta(rectus!.place) > strong.radius(rectus!.place, 90) - slight.radius(rectus!.place, 90));
  }
});

test.each([[1e308, 1e308], [1e308, 6], [0.125, 0.375], [14, 1e308]] as const)(
  "the covered muscle and navel keep their lengths for thickness %s and cover %s",
  (thickness, layer) => {
    // Every station from seat through ribs has mean radius 100 mm.
    const tape = 200 * Math.PI;
    const { swellings } = measureHumanLimb(HUMAN_TRUNK_FORM, {
      ...humanBodyAnatomyResolve(F1_PARAMETERS),
      hipCircumference: tape, highHipCircumference: tape, waistCircumference: tape, underbustCircumference: tape,
      rectusAbdominisThickness: thickness, abdominalSubcutaneousFatThickness: layer,
    });
    const seam = 100 * Math.PI / 180 * (21.6 - 24 / Math.SQRT2);
    const opening = 100 * Math.PI / 180 * 8.6;
    const muscle = thickness * (seam / AutoMovieGeometryMath.hypot(seam, layer));
    const navel = -0.724 * opening * (layer / AutoMovieGeometryMath.hypot(opening, layer));
    for (const name of ["rectusLower", "rectus", "rectusUpper"])
      assert.ok(Math.abs(swellings[name]! / muscle - 1) < 1e-12, name);
    assert.ok(Math.abs(swellings.navel! / navel - 1) < 1e-12);
  },
);

test("independent abdominal readings retain a fitted waist tape and both callipers", () => {
  const body = humanBodyAnatomyResolve(F1_PARAMETERS);
  const form = {
    ...HUMAN_TRUNK_FORM,
    stations: HUMAN_TRUNK_FORM.stations.slice(0, 4),
    breast: undefined,
    reach: { from: 0, root: 0, to: 2, depth: 0 },
  };
  const waist = form.stations.find(({ section }) => section === "waist")!.place;
  for (const rectusAbdominisThickness of [8, 14]) for (const abdominalSubcutaneousFatThickness of [6, 28]) {
    const sizes = measureHumanLimb(form, { ...body, rectusAbdominisThickness, abdominalSubcutaneousFatThickness });
    const skin = fitHumanLimb(form, sizes);
    const at = (turn: number) => skin.radius(waist, turn);
    assert.ok(Math.abs(spanHumanSkin(at, 0) - body.waistBreadth) <= 0.1);
    assert.ok(Math.abs(spanHumanSkin(at, 90) - body.waistDepth) <= 0.1);
    assert.ok(Math.abs(tapeHumanSkin(at) - body.waistCircumference) <= 0.01);
  }
});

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
