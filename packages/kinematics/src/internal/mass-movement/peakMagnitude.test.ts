import assert from "node:assert/strict";
import { test } from "vitest";

import { peakMagnitude } from "./peakMagnitude";

test("a cancelling vector retains its interior maximum under changes of units", () => {
  for (const scale of [1e-200, 1, 1e200, 4 * Number.MIN_VALUE]) {
    const term = (factor: number) => ({ x: scale * factor, y: 0, z: 0 });
    assert.equal(peakMagnitude([term(0), term(1), term(-1)]), scale / 4);
    assert.equal(peakMagnitude([term(-1), term(0)]), scale);
    assert.equal(peakMagnitude([term(0), term(0)]), 0);
  }
  for (const scale of [1e-200, 1, 1e200]) {
    const term = (t: number) => ({ x: 3 * scale * t, y: -4 * scale * t, z: 0 });
    const peak = peakMagnitude([term(0), term(1), term(-1)]);
    assert.ok(Math.abs(peak / scale - 1.25) < 1e-14);
  }
});
