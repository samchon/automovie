import assert from "node:assert/strict";
import { test } from "vitest";

import { rankHumanLimbFit } from "./rankHumanLimbFit";

test("a single failing tape cannot displace twelve inside their budgets", (): void => {
  const miss = rankHumanLimbFit([1.01]);
  const fit = rankHumanLimbFit(Array<number>(12).fill(0.11), miss);
  assert.ok(fit.within && !fit.settled);
  assert.equal(rankHumanLimbFit([1.01], fit), fit);
  assert.ok(rankHumanLimbFit(Array<number>(15).fill(0.1), fit).settled);
});

test("an impossible tape leaves the nearer trial on the other sites and keeps the first tie", (): void => {
  const second = rankHumanLimbFit([20, 0.2], rankHumanLimbFit([20, 0.3]));
  assert.equal(second.total, 20.2);
  assert.equal(rankHumanLimbFit([20, 0.2], second), second);
});
