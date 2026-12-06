import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { isSameHumanGroupTurnKey } from "./isSameHumanGroupTurnKey";

describe("isSameHumanGroupTurnKey", () => {
  const eps: number = Number.EPSILON;

  test("accepts at most 64 units of roundoff relative to the larger magnitude", () => {
    assert.equal(isSameHumanGroupTurnKey(1, 1 + 64 * eps), true);
    assert.equal(isSameHumanGroupTurnKey(1, 1 + 128 * eps), false);
    const big: number = 2 ** 40;
    assert.equal(isSameHumanGroupTurnKey(big, big * (1 + 32 * eps)), true);
    assert.equal(isSameHumanGroupTurnKey(big, big * (1 + 256 * eps)), false);
  });

  test("measures roundoff absolutely below unit magnitude", () => {
    assert.equal(isSameHumanGroupTurnKey(0, 32 * eps), true);
    assert.equal(isSameHumanGroupTurnKey(1e-20, -1e-20), true);
    assert.equal(isSameHumanGroupTurnKey(0, 1e-12), false);
  });

  test("is symmetric", () => {
    for (const [a, b] of [
      [1, 1 + 64 * eps],
      [3, 3.0000001],
      [-2, -2 - 100 * eps],
    ] as const)
      assert.equal(isSameHumanGroupTurnKey(a, b), isSameHumanGroupTurnKey(b, a));
  });
});
