import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { qualifyPlanPhysicalCoupledTargets } from "./qualifyPlanPhysicalCoupledTargets";

describe("qualifyPlanPhysicalCoupledTargets", () => {
  test("keys a bone by its body without collisions across the separator", () => {
    assert.equal(qualifyPlanPhysicalCoupledTargets("hero", "arm"), '["hero","arm"]');
    assert.notEqual(
      qualifyPlanPhysicalCoupledTargets("a.b", "c"),
      qualifyPlanPhysicalCoupledTargets("a", "b.c"),
    );
  });
});
