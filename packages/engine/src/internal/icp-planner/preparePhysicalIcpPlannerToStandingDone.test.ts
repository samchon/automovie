import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalIcpPlannerToStandingDone } from "./preparePhysicalIcpPlannerToStandingDone";

describe("preparePhysicalIcpPlannerToStandingDone", () => {
  const done = preparePhysicalIcpPlannerToStandingDone({ maxErrorToStanding: 0.05 });
  const output = { position: { x: 0, z: 0 }, velocity: { x: 0, z: 0 }, done: true };

  test("needs the plan done", () => {
    assert.equal(done({ output: { ...output, done: false }, capture: { x: 0, z: 0 } }), false);
  });

  test("needs the capture point strictly within the error", () => {
    assert.equal(done({ output, capture: { x: 0.03, z: 0.039 } }), true);
    assert.equal(done({ output, capture: { x: 0.03, z: 0.04 } }), false);
  });
});
