import type { IAutoMovieMotionError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { admitBreathLayer } from "./admitBreathLayer";

test("declares the breathing it admits, keeping only the bouts it can drive", () => {
  assert.deepEqual(admitBreathLayer({}), {
    success: true,
    value: { type: "breath" },
  });
  const bouts: ReturnType<typeof admitBreathLayer> = admitBreathLayer({
    exertion: [
      { start: 0, end: 10, level: 2 },
      { start: 20, end: 30, level: 0.5 },
    ],
  });
  assert.ok(!bouts.success && bouts.value !== null);
  assert.deepEqual(
    bouts.errors.map(({ axis }: IAutoMovieMotionError) => axis),
    ["exertion.level"],
  );
  assert.deepEqual(bouts.value.exertion, [{ start: 20, end: 30, level: 0.5 }]);
});

test("declares no breathing at a rate that is not positive, or with no bout left", () => {
  const still: ReturnType<typeof admitBreathLayer> = admitBreathLayer({ rate: 0 });
  assert.ok(!still.success && still.value === null);
  assert.deepEqual(
    still.errors.map(({ axis }: IAutoMovieMotionError) => axis),
    ["rate"],
  );
  const spent: ReturnType<typeof admitBreathLayer> = admitBreathLayer({
    exertion: [{ end: 5, level: 0.5, recovery: 0 }],
  });
  assert.ok(!spent.success && spent.value === null);
});
