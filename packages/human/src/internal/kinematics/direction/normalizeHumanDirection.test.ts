import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { normalizeHumanDirection } from "./normalizeHumanDirection";

describe("normalizeHumanDirection", () => {
  test("normalizes the anatomical triple without reading later components", () => {
    const direction: number[] = [3, -4, -0, 9];
    const measured = normalizeHumanDirection(direction);
    assert.deepEqual(measured, [0.6, -0.8, -0]);
    measured[0] = 12;
    assert.deepEqual(direction, [3, -4, -0, 9]);
  });

  test("refuses a zero direction and keeps the division results of an overflowing norm", () => {
    assert.throws(() => normalizeHumanDirection([0, 0, 0]), /has no length/);
    assert.deepEqual(
      normalizeHumanDirection([Number.MAX_VALUE, Number.MAX_VALUE, 0]),
      [0, 0, 0],
    );
  });
});
