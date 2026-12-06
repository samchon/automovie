import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalStanceSeatToward } from "./preparePhysicalStanceSeatToward";

describe("preparePhysicalStanceSeatToward", () => {
  const toward = preparePhysicalStanceSeatToward(0.25);

  test("ramps by at most one step either way", () => {
    assert.equal(toward(0, 1), 0.25);
    assert.equal(toward(1, 0), 0.75);
  });

  test("lands on a target within a step", () => {
    assert.equal(toward(0.875, 1), 1);
    assert.equal(toward(0.5, 0.5), 0.5);
  });
});
