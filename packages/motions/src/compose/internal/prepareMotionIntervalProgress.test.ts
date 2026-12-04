import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import { prepareMotionIntervalProgress } from "../../internal/phase-clock/prepareMotionIntervalProgress";

test("shapes the uniform share with the minimum-jerk quintic", () => {
  const progress = prepareMotionIntervalProgress(1, 3);
  // At a quarter share, 10u? ? 15u? + 6u? equals 0.103515625.
  assert.ok(nclose(progress(1.5), 0.103515625, 1e-12));
});
