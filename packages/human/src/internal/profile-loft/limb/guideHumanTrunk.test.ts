import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import { frameHumanLimb } from "./frameHumanLimb";
import { guideHumanTrunk } from "./guideHumanTrunk";

test("a level waist and chest chord shares the turn towards the notch over both intervals", () => {
  const frame = frameHumanLimb([[0, 0, 0], [0, 100, 0]], [0, 0, 1]);
  const station = { girth: {}, front: 0, side: 0, ratio: 1, square: 0 };
  const form: IHumanLimbForm = {
    stations: [
      { ...station, place: 0, section: "waist" }, { ...station, place: 2, section: "chest" },
      { ...station, place: 3, corner: "front" }, { ...station, place: 3.5, corner: "behind" },
    ],
    reach: { from: 0, root: 0, to: 5, tip: 4, depth: 0 }, swellings: {},
  };
  const skin: IHumanLimbSkin = { middle: () => [0, 0], radius: (p) => p <= 2 ? 120 : 60 };
  const drawn = guideHumanTrunk(skin, form, frame, 0, false);
  for (const y of [0, 35, 100, 165, 200, 235, 265, 300]) {
    const expected = 120 - 0.002 * y * (y - 200);
    assert.ok(Math.abs(drawn.radius(y / 100, 90) - expected) < 1e-6);
    assert.equal(drawn.radius(y / 100, 0), skin.radius(y / 100, 0));
  }
});

test("inclined sections meet both straight neck lines despite an intervening shift in the section centre", () => {
  const frame = frameHumanLimb([[0, 0, 0], [0, 100, 20]], [0, 0, 1]);
  const station = (place: number, fields: Partial<IHumanLimbForm.IStation>): IHumanLimbForm.IStation =>
    ({ place, girth: {}, front: 0, side: 0, ratio: 1, square: 0, ...fields });
  const form: IHumanLimbForm = {
    stations: [
      station(0, { section: "waist" }), station(1, { section: "chest" }),
      station(2, { corner: "front" }), station(3, { corner: "behind" }), station(4, {}),
    ],
    reach: { from: 0, root: 0, to: 5, tip: 4, depth: 0 },
    swellings: {},
  };
  const skin: IHumanLimbSkin = { middle: (p) => [0, p === 3.5 ? 2 : 0], radius: () => 40 };
  const drawn = guideHumanTrunk(skin, form, frame, 0, false);
  assert.ok(Math.abs(drawn.radius(3.5, 90) - 38) < 1e-9);
  assert.ok(Math.abs(drawn.radius(3.5, -90) - 42) < 1e-9);
  assert.equal(drawn.radius(3.5, 0), 40);
  assert.equal(drawn.radius(2, 90), 40);
  assert.equal(drawn.radius(4, -90), 40);
});
