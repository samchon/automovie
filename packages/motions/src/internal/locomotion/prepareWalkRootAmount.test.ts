import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareWalkRootAmount } from "./prepareWalkRootAmount";

test("gathers and sheds the walk by minimum-jerk shares, clamped to [0, 1]", () => {
  // Gathers over [1, 3], sheds over [6, 7].
  const amount: (t: number) => number = prepareWalkRootAmount(1, 2, 6, 1);
  assert.equal(amount(0), 0);
  assert.equal(amount(1), 0);
  // 10u³ − 15u⁴ + 6u⁵ is ½ at the middle.
  assert.equal(amount(2), 0.5);
  assert.equal(amount(3), 1);
  assert.equal(amount(5), 1);
  assert.equal(amount(6.5), 0.5);
  assert.equal(amount(7), 0);
  assert.equal(amount(9), 0);
});

test("takes the lesser share when the spans overlap", () => {
  const amount: (t: number) => number = prepareWalkRootAmount(0, 2, 1, 2);
  // At 1 s it is halfway up and only starting down.
  assert.equal(amount(1), 0.5);
  assert.equal(amount(2), 0.5);
});
