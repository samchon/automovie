import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import { prepareHumanLimbFit } from "./prepareHumanLimbFit";

const station = (place: number, fields: Partial<IHumanLimbForm.IStation>): IHumanLimbForm.IStation =>
  ({ place, girth: { neckCircumference: 1 }, front: 0, side: 0, ratio: 1, square: 0, ...fields });
const FORM: IHumanLimbForm = {
  stations: [
    station(0, { section: "waist" }), station(1, { section: "chest" }),
    station(2, { corner: "front" }), station(3, { corner: "behind", front: 0.2 }), station(4, {}),
  ],
  hip: { crotch: -3, seat: -2, highHip: -1, waist: 0, end: 1 },
  reach: { from: 0, root: 0, to: 5, tip: 4, depth: 0 },
  swellings: {},
};

test("a fit requires the tape used by its sections", () => {
  assert.throws(() => prepareHumanLimbFit(FORM, {}), { name: "RangeError", message: "Missing measure: neckCircumference" });
});

test.each([0, 1, 3])("the first station %i sets which neck landmarks a fitted trunk can use", (first) => {
  const fit = prepareHumanLimbFit(FORM, { neckCircumference: 80 * Math.PI }, undefined, first);
  const tube = fit([[0, 0, 0], [0, 100, 0], [0, 200, 0], [0, 300, 0], [0, 400, 0], [0, 500, 0]], [0, 0, 1]);
  const point = tube.at(3, 90);
  // Without the notch the 40 mm radius keeps its 8 mm shift. With it the skin follows the two fitted ends.
  const expected = first <= 2 ? (tube.at(2, 90)[2] + tube.at(4, 90)[2]) / 2 : 48;
  assert.ok(Math.abs(point[2] - expected) < 0.01);
  assert.ok(Math.abs(tube.placeOf(point)! - 3) < 1e-6);
  assert.ok(Math.abs(tube.placeOf(tube.at(4, 0))! - 4) < 1e-6);
});
