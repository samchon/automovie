import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { readMotionTakeHumanInput } from "./readMotionTakeHumanInput";

describe("readMotionTakeHumanInput", () => {
  test("reads the input the source registers for the shot", () => {
    const hero = { seed: "7" };
    assert.equal(readMotionTakeHumanInput({ B: hero }, "B"), hero);
  });

  test("refuses a shot without a registered input, including an inherited name", () => {
    for (const shot of ["C", "toString", "constructor"])
      assert.throws(() => readMotionTakeHumanInput({ B: { seed: "7" } }, shot), {
        message: `take-provider: no Human source registered for shot ${shot}`,
      });
  });
});
