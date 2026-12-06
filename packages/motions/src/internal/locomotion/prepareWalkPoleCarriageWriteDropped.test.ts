import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareWalkPoleCarriageWriteDropped } from "./prepareWalkPoleCarriageWriteDropped";

test("lowers the prop by a minimum-jerk share of its drop, clamped to the drop", () => {
  const dropped: (t: number) => number = prepareWalkPoleCarriageWriteDropped(2);
  assert.equal(dropped(-1), 0);
  assert.equal(dropped(0), 0);
  assert.equal(dropped(1), 0.5);
  assert.equal(dropped(2), 1);
  assert.equal(dropped(3), 1);
});

test("drops at once when the plant has no time", () => {
  const dropped: (t: number) => number = prepareWalkPoleCarriageWriteDropped(0);
  assert.equal(dropped(0), 1);
  assert.equal(dropped(-1), 1);
});
