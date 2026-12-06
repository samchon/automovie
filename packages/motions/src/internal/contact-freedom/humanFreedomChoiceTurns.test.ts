import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFreedomChoiceTurns } from "./humanFreedomChoiceTurns";

test("lists the turns outward from zero, the hand's own sense first, ending on the half turn once", (): void => {
  assert.deepEqual(humanFreedomChoiceTurns(60, "right"), [0, 60, -60, 120, -120, 180]);
  assert.deepEqual(humanFreedomChoiceTurns(60, "left"), [0, -60, 60, -120, 120, 180]);
  assert.deepEqual(humanFreedomChoiceTurns(45, "right"), [0, 45, -45, 90, -90, 135, -135, 180]);
});

test("stops short of the half turn when the spacing does not divide it", (): void => {
  assert.deepEqual(humanFreedomChoiceTurns(70, "right"), [0, 70, -70, 140, -140]);
  assert.deepEqual(humanFreedomChoiceTurns(200, "right"), [0]);
  assert.deepEqual(humanFreedomChoiceTurns(Infinity, "right"), [0]);
});

test("refuses a spacing that is not positive or whose count of turns to the half turn is not a safe integer", (): void => {
  for (const step of [0, -15, 1e-300])
    assert.throws(() => humanFreedomChoiceTurns(step, "left"), RangeError, String(step));
});
