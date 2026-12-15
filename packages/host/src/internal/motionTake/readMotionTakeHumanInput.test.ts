import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readMotionTakeHumanInput } from "./readMotionTakeHumanInput";

describe("readMotionTakeHumanInput", () => {
  test("requires an own shot registration even for names inherited from Object.prototype", () => {
    assert.equal(
      readMotionTakeHumanInput({ constructor: { seed: "7" } }, "constructor").success,
      true,
    );
    for (const shot of ["C", "toString", "constructor"]) {
      const refused = readMotionTakeHumanInput({ B: { seed: "7" } }, shot);
      assert.equal(refused.success, false);
      assert.equal(refused.value, null);
      assert.equal(refused.errors[0]?.reason, `take-provider: no Human source registered for shot ${shot}`);
    }
  });
});
