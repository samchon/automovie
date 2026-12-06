import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mechanismCrankSlider } from "./mechanismCrankSlider";

describe("mechanismCrankSlider", () => {
  test("defaults the offset and dead angle to zero", () => {
    const result = mechanismCrankSlider({ leader: "crank", crank: 0.1, rod: 0.3 });
    assert.ok(result.success);
    assert.deepEqual(result.value, { type: "crankSlider", leader: "crank", crank: 0.1, rod: 0.3, offset: 0, dead: 0 });
  });

  test("needs a rod longer than the throw plus the absolute offset", () => {
    const result = mechanismCrankSlider({ leader: "crank", crank: 0.1, rod: 0.15, offset: -0.05 });
    assert.ok(!result.success);
    assert.equal(result.type, "rod");
    assert.ok(result.feasible !== null && result.feasible.type === "range");
    assert.equal(result.feasible.minimum, 0.1 + 0.05);
    const passing = mechanismCrankSlider({ leader: "crank", crank: 0.1, rod: 0.16, offset: -0.05, dead: 10 });
    assert.ok(passing.success && passing.value.offset === -0.05 && passing.value.dead === 10);
  });

  test("refuses a non-positive throw", () => {
    const result = mechanismCrankSlider({ leader: "crank", crank: 0, rod: 1 });
    assert.ok(!result.success && result.type === "radius" && result.axis === "crank");
  });
});
