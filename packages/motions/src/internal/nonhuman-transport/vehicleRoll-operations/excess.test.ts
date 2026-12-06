import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IVehicleRollGridInput } from "./IVehicleRollGridInput";
import { excess } from "./excess";

function state(speed: number, reverse: boolean): IVehicleRollGridInput {
  return { distance: 0, curvature: 0, grade: 0, reverse, speed };
}

describe("excess", () => {
  test("adds exactly nothing for a factor of exactly 1", () => {
    assert.equal(excess(state(3, true), 1, true), 0);
    assert.ok(Object.is(excess(state(-3, false), 1, false), 0));
  });

  test("rolls the speed's share beyond the factor, v (k - 1)", () => {
    // 4 m/s at k = 1.25 rolls 1 m/s more; at k = 0.5, 2 m/s less.
    assert.equal(excess(state(4, false), 1.25, true), 1);
    assert.equal(excess(state(4, false), 0.5, false), -2);
  });

  test("turns the sign in reverse only for a signed read", () => {
    assert.equal(excess(state(4, true), 1.25, true), -1);
    assert.equal(excess(state(4, true), 1.25, false), 1);
  });
});
