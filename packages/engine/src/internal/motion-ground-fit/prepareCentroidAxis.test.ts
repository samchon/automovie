import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCentroidAxis } from "./prepareCentroidAxis";

describe("prepareCentroidAxis", () => {
  test("returns the arithmetic mean with a unit divisor", () => {
    const contacts = [{ x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 6, y: 0, z: 0 }];
    assert.deepEqual(prepareCentroidAxis(contacts, "x", 4), { numerator: 3, divisor: 1 });
  });
  test("sums in reduced units when the total overflows and keeps the mean in range", () => {
    const big: number = Number.MAX_VALUE;
    const contacts = [{ x: big, y: 0, z: 0 }, { x: big, y: 0, z: 0 }];
    assert.deepEqual(prepareCentroidAxis(contacts, "x", 4), { numerator: big, divisor: 1 });
  });
  test("returns to plain units when cancellation brings the sum back", () => {
    const big: number = Number.MAX_VALUE;
    const contacts = [{ x: big, y: 0, z: 0 }, { x: big, y: 0, z: 0 }, { x: -big, y: 0, z: 0 }, { x: -big, y: 0, z: 0 }];
    assert.deepEqual(prepareCentroidAxis(contacts, "x", 8), { numerator: 0, divisor: 1 });
  });
  test("defers division of a subnormal mean to keep its precision", () => {
    const tiny: number = 2 ** -1074;
    const contacts = [{ x: 0, y: 0, z: tiny }, { x: 0, y: 0, z: 0 }];
    assert.deepEqual(prepareCentroidAxis(contacts, "z", 4), { numerator: tiny, divisor: 2 });
  });
});
