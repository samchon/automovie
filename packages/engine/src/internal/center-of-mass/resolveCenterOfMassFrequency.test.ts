import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveCenterOfMassFrequency } from "./resolveCenterOfMassFrequency";

describe("resolveCenterOfMassFrequency", (): void => {
  test("is the inverted pendulum's sqrt(g / l)", (): void => {
    assert.equal(resolveCenterOfMassFrequency(1, 4), 2);
    assert.equal(resolveCenterOfMassFrequency(2.5, 10), 2);
    assert.equal(resolveCenterOfMassFrequency(1), Math.sqrt(9.80665));
  });

  test("refuses a length or gravity that is not positive", (): void => {
    assert.throws((): number => resolveCenterOfMassFrequency(0, 9.8), /positive length and gravity, got 0 and 9.8/);
    assert.throws((): number => resolveCenterOfMassFrequency(1, -1), /got 1 and -1/);
  });
});
