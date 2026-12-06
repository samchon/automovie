import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { accumulateHumanAuditTravel } from "./accumulateHumanAuditTravel";

describe("accumulateHumanAuditTravel", () => {
  test("adds each segment's step to its travel so far, in place of the step", () => {
    const before: Float64Array = Float64Array.of(1, 0.5, 0);
    const more: Float64Array = Float64Array.of(0.25, 0, 2);
    const travelled: Float64Array = accumulateHumanAuditTravel(before, more);
    assert.equal(travelled, more);
    assert.deepEqual([...travelled], [1.25, 0.5, 2]);
    // The earlier travel stays as it was.
    assert.deepEqual([...before], [1, 0.5, 0]);
  });
});
