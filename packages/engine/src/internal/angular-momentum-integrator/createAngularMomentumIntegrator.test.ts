import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createAngularMomentumIntegrator } from "./createAngularMomentumIntegrator";

describe("createAngularMomentumIntegrator", () => {
  test("starts unstuck with a zero integral, fresh each time", () => {
    const state = createAngularMomentumIntegrator();
    assert.deepEqual(state, { stuck: false, integral: { x: 0, y: 0 } });
    assert.notEqual(createAngularMomentumIntegrator().integral, state.integral);
  });
});
