import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mechanismBelt } from "./mechanismBelt";

describe("mechanismBelt", () => {
  test("keeps equal rim speeds ω₁r₁ = ω₂r₂, turning an open belt the same way", () => {
    const result = mechanismBelt({ leader: "motor", driver: 0.1, driven: 0.4 });
    assert.ok(result.success);
    assert.deepEqual(result.value, { type: "ratio", leader: "motor", ratio: 0.25 });
  });

  test("reverses the driven wheel on a crossed belt", () => {
    const result = mechanismBelt({ leader: "motor", driver: 0.3, driven: 0.15, crossed: true });
    assert.ok(result.success);
    assert.equal(result.value.ratio, -2);
  });

  test("refuses a non-positive radius", () => {
    const driver = mechanismBelt({ leader: "m", driver: 0, driven: 1 });
    assert.ok(!driver.success && driver.type === "radius" && driver.axis === "driver");
    const driven = mechanismBelt({ leader: "m", driver: 1, driven: -1 });
    assert.ok(!driven.success && driven.axis === "driven");
  });
});
