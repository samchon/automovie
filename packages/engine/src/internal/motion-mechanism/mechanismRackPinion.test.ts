import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { mechanismRackPinion } from "./mechanismRackPinion";

describe("mechanismRackPinion", () => {
  test("moves the rack one pitch circumference per pinion turn", () => {
    const result = mechanismRackPinion({ leader: "p", radius: 0.05, from: "pinion" });
    assert.ok(result.success);
    assert.ok(nclose(result.value.ratio * 360, 2 * Math.PI * 0.05, 1e-15));
    assert.equal(result.value.offset, 0);
  });

  test("inverts the ratio when the rack leads", () => {
    const pinion = mechanismRackPinion({ leader: "p", radius: 0.05, from: "pinion" });
    const rack = mechanismRackPinion({ leader: "r", radius: 0.05, from: "rack", offset: 3 });
    assert.ok(pinion.success && rack.success);
    assert.ok(nclose(rack.value.ratio * pinion.value.ratio, 1, 1e-15));
    assert.equal(rack.value.offset, 3);
  });

  test("refuses a non-positive pitch radius", () => {
    const result = mechanismRackPinion({ leader: "p", radius: 0, from: "rack" });
    assert.ok(!result.success && result.type === "radius" && result.axis === "radius");
  });
});
