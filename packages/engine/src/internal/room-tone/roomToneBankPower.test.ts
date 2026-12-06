import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IRoomToneBand } from "./IRoomToneBand";
import { roomToneBankPower } from "./roomToneBankPower";

/** A band of gain `gain` with b0 = 0: zero response. */
const silent: IRoomToneBand = { gain: 1, b0: 0, a1: 0, a2: 0 };
/** b0 = 1, a1 = a2 = 0: H = (1 − z^−2)², |H|² = 16 sin⁴ω, mean over (0, π) 6. */
const comb: IRoomToneBand = { gain: 1, b0: 1, a1: 0, a2: 0 };

describe("roomToneBankPower", (): void => {
  test("a silent bank has no power", (): void => {
    assert.equal(roomToneBankPower([silent]), 0);
  });

  test("the comb's power is the mean of 16 sin⁴ω, which is 6", (): void => {
    assert.ok(Math.abs(roomToneBankPower([comb]) - 6) < 1e-12);
  });

  test("scales with the gain squared", (): void => {
    assert.ok(Math.abs(roomToneBankPower([{ ...comb, gain: 2 }]) - 24) < 1e-11);
  });
});
