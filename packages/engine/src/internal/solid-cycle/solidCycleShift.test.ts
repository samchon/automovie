import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidCycleShift } from "./solidCycleShift";

describe("solidCycleShift", () => {
  test("moves a value by whole periods to the image nearest the reference", () => {
    assert.equal(solidCycleShift(1, 10, 4), 9);
    assert.equal(solidCycleShift(9, 1, 4), 1);
    assert.equal(solidCycleShift(1, 1.5, 4), 1);
  });

  test("leaves a value without a period", () => {
    assert.equal(solidCycleShift(1, 10, undefined), 1);
  });
});
