import type { IAutoMovieVehicleTwoWheel } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { ideal } from "./ideal";

const BIKE: IAutoMovieVehicleTwoWheel = {
  type: "two-wheel",
  wheelbase: 1.4,
  rear: 0,
  caster: 0.1,
  lean: 45,
  wheels: [],
};

describe("ideal", () => {
  test("takes the limit itself without a tyre", () => {
    assert.equal(ideal(BIKE), 45);
  });

  test("solves phi + asin(r sin phi) = limit for a crowned tyre", () => {
    // With r = crown / (height - crown), sin(g - phi) = r sin phi gives the
    // closed form tan(phi) = sin g / (r + cos g).
    const tyre = { crown: 0.06, height: 0.62 };
    const r: number = tyre.crown / (tyre.height - tyre.crown);
    const g: number = (45 * Math.PI) / 180;
    const expected: number = (Math.atan2(Math.sin(g), r + Math.cos(g)) * 180) / Math.PI;
    assert.ok(Math.abs(ideal({ ...BIKE, tyre }) - expected) <= 1e-12);
  });

  test("leans less than the limit on any crowned tyre", () => {
    assert.ok(ideal({ ...BIKE, tyre: { crown: 0.02, height: 0.6 } }) < 45);
  });
});
