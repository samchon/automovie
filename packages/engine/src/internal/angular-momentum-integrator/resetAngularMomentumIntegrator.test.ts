import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resetAngularMomentumIntegrator } from "./resetAngularMomentumIntegrator";

describe("resetAngularMomentumIntegrator", () => {
  test("clears the stuck flag and keeps a copy of the integral", () => {
    const integral = { x: 0.2, y: -0.1 };
    const reset = resetAngularMomentumIntegrator({ stuck: true, integral });
    assert.deepEqual(reset, { stuck: false, integral: { x: 0.2, y: -0.1 } });
    assert.notEqual(reset.integral, integral);
  });
});
