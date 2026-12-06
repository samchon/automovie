import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalStanceSeatLowPass } from "./preparePhysicalStanceSeatLowPass";

describe("preparePhysicalStanceSeatLowPass", () => {
  // The filter's time constant is 1/120 s.
  test("moves by dt over the time constant", () => {
    assert.equal(preparePhysicalStanceSeatLowPass(1 / 240)(2, 10), 6);
  });

  test("reads the measurement whole once dt reaches the time constant", () => {
    assert.equal(preparePhysicalStanceSeatLowPass(1)(2, 10), 10);
  });
});
