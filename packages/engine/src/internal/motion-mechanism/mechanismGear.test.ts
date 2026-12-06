import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mechanismGear } from "./mechanismGear";

describe("mechanismGear", () => {
  test("turns an external mesh against the driver by driver/driven teeth", () => {
    const result = mechanismGear({ leader: "a", driver: 12, driven: 36 });
    assert.ok(result.success);
    assert.deepEqual(result.value, { type: "ratio", leader: "a", ratio: -1 / 3, offset: 0 });
  });

  test("turns an internal ring with the driver and keeps the offset", () => {
    const result = mechanismGear({ leader: "a", driver: 20, driven: 80, internal: true, offset: 15 });
    assert.ok(result.success);
    assert.equal(result.value.ratio, 0.25);
    assert.equal(result.value.offset, 15);
  });

  test("refuses fewer than one tooth on either gear", () => {
    const driver = mechanismGear({ leader: "a", driver: 0.5, driven: 10 });
    assert.ok(!driver.success && driver.type === "teeth" && driver.axis === "driver");
    const driven = mechanismGear({ leader: "a", driver: 10, driven: 0 });
    assert.ok(!driven.success && driven.axis === "driven");
  });
});
