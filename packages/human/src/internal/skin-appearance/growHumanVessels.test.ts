import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { growHumanVessels } from "./growHumanVessels";
import { streamHumanPattern } from "./streamHumanPattern";

test("omitting vessel pixels preserves every branch draw and the next tissue sample", () => {
  function grow(draw: boolean) {
    const next = streamHumanPattern(27);
    let calls = 0;
    const floor = vi.spyOn(Math, "floor");
    try {
      const field = growHumanVessels(64, 0.5, 2, () => {
        ++calls;
        return next();
      }, draw);
      return { field, calls, sample: next(), bounds: floor.mock.calls.length };
    } finally {
      floor.mockRestore();
    }
  }
  const visible = grow(true);
  const omitted = grow(false);
  assert.ok(visible.field?.some((value) => value > 0));
  assert.equal(omitted.field, null);
  assert.equal(omitted.calls, visible.calls);
  assert.equal(omitted.sample, visible.sample);
  // Each dab consumes a turn draw and locates at most two pixel boundaries.
  assert.ok(visible.bounds <= 2 * visible.calls);
  assert.equal(omitted.bounds, 0);
});
