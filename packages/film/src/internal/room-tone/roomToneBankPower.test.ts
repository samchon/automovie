import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRoomToneBand } from "./IRoomToneBand";
import { roomToneBankPower } from "./roomToneBankPower";

/** A band of gain `gain` with b0 = 0: zero response. */
const silent: IRoomToneBand = { gain: 1, b0: 0, a1: 0, a2: 0 };
/** b0 = 1, a1 = a2 = 0: H = (1 − z^−2)², |H|² = 16 sin⁴ω, mean over (0, π) 6. */
const comb: IRoomToneBand = { gain: 1, b0: 1, a1: 0, a2: 0 };

describe("roomToneBankPower", (): void => {
  test("a silent bank has no power", (): void => {
    assert.equal(roomToneBankPower([], [silent], 64), 0);
  });

  test("the comb's power is the mean of 16 sin⁴ω, which is 6", (): void => {
    assert.ok(Math.abs(roomToneBankPower([], [comb], 64) - 6) < 1e-12);
  });

  test("scales with the gain squared", (): void => {
    assert.ok(Math.abs(roomToneBankPower([], [{ ...comb, gain: 2 }], 64) - 24) < 1e-11);
  });

  test("the slope stands in front of the bands", (): void => {
    // 16 sin⁴ω = 6 − 8 cos 2ω + 2 cos 4ω, and 1 / |1 − z⁻¹/2|² has the cosine
    // means 2^−n / 0.75, so the power is (6 − 8/4 + 2/16) / 0.75 = 5.5.
    assert.ok(Math.abs(roomToneBankPower([{ b0: 1, b1: 0, a1: -0.5 }], [comb], 64) - 5.5) < 1e-12);
  });
});
