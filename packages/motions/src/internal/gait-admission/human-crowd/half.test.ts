import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { half } from "./half";

describe("half", () => {
  test("spans the shoulder joint's half width and the upper arm's radius", () => {
    // 0.19 m to the shoulder joint and a 0.05 m arm: 0.24 m.
    const breadth: number = half({
      body: { measure: { shoulderHalfWidth: 0.19, upperArmRadius: 0.05 } },
    });
    assert.ok(Math.abs(breadth - 0.24) <= 1e-15);
  });
});
