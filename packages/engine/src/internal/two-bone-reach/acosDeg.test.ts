import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { acosDeg } from "./acosDeg";

describe("acosDeg", (): void => {
  test("reads the arccosine in degrees at the closed-form angles", (): void => {
    assert.equal(acosDeg(1), 0);
    assert.equal(acosDeg(-1), 180);
    assert.ok(Math.abs(acosDeg(0) - 90) <= 1e-12);
    assert.ok(Math.abs(acosDeg(0.5) - 60) <= 1e-12);
  });

  test("clamps a cosine rounded past the unit interval to its end", (): void => {
    assert.equal(acosDeg(1 + 1e-15), 0);
    assert.equal(acosDeg(-1.5), 180);
  });
});
