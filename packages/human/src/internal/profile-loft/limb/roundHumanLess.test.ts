import assert from "node:assert/strict";
import { test } from "vitest";

import { roundHumanLess } from "./roundHumanLess";

test("two lengths that lie apart give the lesser one", (): void => {
  assert.equal(roundHumanLess(100, 80, 20), 80);
  assert.equal(roundHumanLess(80, 100, 20), 80);
});

test("the change from one to the other has no edge", (): void => {
  // One length grows and the other stays, so the slope falls from 1 to 0 on the way.
  const slopeAt = (a: number): number => (roundHumanLess(a + 1e-4, 100, 20) - roundHumanLess(a - 1e-4, 100, 20)) / 2e-4;
  for (const [a, slope] of [[80, 1], [90, 0.75], [100, 0.5], [110, 0.25], [120, 0]] as const)
    assert.ok(Math.abs(slopeAt(a) - slope) < 1e-4, `${slopeAt(a)} at ${a}`);
  assert.equal(roundHumanLess(100, 100, 20), 95);
});
