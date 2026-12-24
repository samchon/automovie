import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { rateAllowance } from "./rateAllowance";

const phases = [{ interval: { start: 0, end: 2 } }, { interval: { start: 2, end: 3 } }];

describe("Allowance of a rate", (): void => {
  test("a limit is kept while the phase lacks no more than the tolerance of time", (): void => {
    // Two seconds that become 2.02 divide a speed by 1.01 and an acceleration by its square.
    assert.ok(Math.abs(rateAllowance(phases, { start: 0.5, end: 1 }, 100, 1, 0.02) - 1) < 1e-9);
    assert.ok(Math.abs(rateAllowance(phases, { start: 0.5, end: 1 }, 100, 2, 0.02) - 2.01) < 1e-9);
  });

  test("the longest phase of a stretch allows the least", (): void => {
    assert.equal(rateAllowance(phases, { start: 1.5, end: 2.5 }, 100, 1, 0.02), rateAllowance(phases, { start: 0, end: 2 }, 100, 1, 0.02));
    assert.ok(rateAllowance(phases, { start: 2, end: 3 }, 100, 1, 0.02) > rateAllowance(phases, { start: 0, end: 2 }, 100, 1, 0.02));
  });
});
