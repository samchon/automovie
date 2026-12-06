import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clearancePhysicalStanceSwing } from "./clearancePhysicalStanceSwing";

describe("clearancePhysicalStanceSwing", () => {
  // 0.2 m g T^2 / (32 leg), with the balance clearance 32.
  test("lifts by a share of the weight over the swing", () => {
    assert.ok(Math.abs(clearancePhysicalStanceSwing(0.4, 10, 0.8, 10, 1) - (0.2 * 100 * 0.16) / (32 * 0.8)) < 1e-15);
  });

  test("never exceeds the given height", () => {
    assert.equal(clearancePhysicalStanceSwing(10, 70, 0.8, 9.8, 0.05), 0.05);
  });
});
