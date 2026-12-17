import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_FOOT_BEARING } from "./HUMAN_FOOT_BEARING";
import { prepareHumanFootSwingTiming } from "./prepareHumanFootSwingTiming";

describe("prepareHumanFootSwingTiming", (): void => {
  const clearance: number = 0.05;

  test("leaves and lands at rest, and travels only above the bearing height", (): void => {
    const at: ReturnType<typeof prepareHumanFootSwingTiming> =
      prepareHumanFootSwingTiming(clearance, HUMAN_FOOT_BEARING);
    for (let i: number = 0; i <= 1000; ++i) {
      const { travel, lift }: ReturnType<typeof at> = at(i / 1000);
      if (travel > 1e-9 && travel < 1 - 1e-9)
        assert.ok(lift > HUMAN_FOOT_BEARING - 1e-9, `${i}: ${lift}`);
    }
    const step: number = 1e-4;
    assert.ok(at(step).lift / step < 1e-3);
    assert.ok(at(1 - step).lift / step < 1e-3);
    assert.ok(Math.abs(at(0.5).lift - clearance) < 1e-12);
    assert.ok(Math.abs(at(0.5).travel - 0.5) < 1e-12);
    assert.deepEqual(at(0), { travel: 0, lift: 0 });
    assert.deepEqual(at(1), { travel: 1, lift: 0 });
  });

  test("travels throughout when no bearing height is given", (): void => {
    const at: ReturnType<typeof prepareHumanFootSwingTiming> =
      prepareHumanFootSwingTiming(clearance, 0);
    assert.ok(at(0.02).travel > 0);
    assert.ok(Math.abs(at(0.25).lift - clearance * Math.SQRT1_2) < 1e-12);
  });
});
