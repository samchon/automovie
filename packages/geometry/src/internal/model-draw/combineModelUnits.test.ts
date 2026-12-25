import assert from "node:assert/strict";
import { test } from "vitest";

import { MODEL_UNIT_EXPONENTS } from "./MODEL_UNIT_EXPONENTS";
import { combineModelUnits } from "./combineModelUnits";

test("any product and quotient of the declared units undo each other", (): void => {
  const units: string[] = Object.keys(MODEL_UNIT_EXPONENTS);
  for (const a of units)
    for (const b of units) {
      assert.equal(combineModelUnits(combineModelUnits(a, b, "*"), b, "/"), a);
      assert.equal(combineModelUnits(combineModelUnits(a, b, "/"), b, "*"), a);
      assert.equal(combineModelUnits(a, b, "*"), combineModelUnits(b, a, "*"));
    }
});

test("a formula passes through units that have no name", (): void => {
  // Force on each metre (linear spring stiffness N/m = kg/s2), then the energy over a square metre of it.
  const line: string = combineModelUnits("N", "m", "/");
  assert.equal(line, "kg/s2");
  assert.deepEqual(MODEL_UNIT_EXPONENTS["kg/s2"], [1, 0, -2, 0]);
  assert.equal(combineModelUnits(line, "m2", "*"), "J");
  assert.equal(combineModelUnits("N", "m2", "/"), "kg/m/s2");
  assert.equal(combineModelUnits("", "m", "/"), "1/m");
  assert.equal(combineModelUnits("degrees", "m", "/"), "degrees/m");
  assert.equal(combineModelUnits("m", "m", "/"), "");
});
