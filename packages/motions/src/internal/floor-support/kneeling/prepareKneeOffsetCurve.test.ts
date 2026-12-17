import assert from "node:assert/strict";
import { test } from "vitest";

import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareKneeOffsetCurve } from "./prepareKneeOffsetCurve";

test("a knee correction follows the interior and never solves again at playback", () => {
  const explored = new Set<number>();
  const correction = (t: number): number => 0.02 * Math.sin(Math.PI * t) ** 2;
  const { heightAt, knots } = requireMotionValue(prepareKneeOffsetCurve([0, 1], (t) => {
    assert.ok(!explored.has(t));
    explored.add(t);
    return correction(t);
  }, 0));
  assert.ok(knots.length > 2);
  const count = explored.size;
  for (const t of [0.5, 0, 1, 0.25, 0.5, 0.75])
    assert.ok(Math.abs(heightAt(t) - correction(t)) < 0.002);
  assert.equal(explored.size, count);
});

test("a discontinuous shin correction cannot be smoothed into a claimed bearing", () => {
  const result = prepareKneeOffsetCurve([0, 1], (t) => t < 0.5 ? 0 : 0.02, 3);
  assert.equal(result.success, false);
});
