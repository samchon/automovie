import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPathKnot } from "./IPathKnot";
import { preparePathTiming } from "./preparePathTiming";
import { realizePathTiming } from "./realizePathTiming";

function knot(position: number, minimum: number = 0): IPathKnot {
  return {
    position, minimum, maximum: 20,
    limits: [{ tangent: 1, curvature: 0, minimum: -2, maximum: 2 }],
  };
}

test("two unit spans from rest have peak speed 1 to 2 and duration 2 to 4", () => {
  const path: ReturnType<typeof preparePathTiming> =
    preparePathTiming([knot(0), knot(1, 1), knot(2)], 0, 0);
  assert.ok(path.success);
  for (const duration of [2, 4, 3, 2]) {
    const profile: ReturnType<typeof realizePathTiming> =
      realizePathTiming(path.value, { duration, exact: true, pins: [[1, duration / 2]] });
    assert.ok(profile.success);
    assert.ok(nclose(profile.value.duration, duration, 0));
    assert.ok(nclose(profile.value.speeds[0], 0, 0));
    assert.ok(nclose(profile.value.speeds[2], 0, 0));
    assert.ok(nclose(profile.value.accelerations[0], -profile.value.accelerations[1], 0));
  }
  for (const duration of [1, 5]) {
    const miss: ReturnType<typeof realizePathTiming> = realizePathTiming(path.value, { duration });
    assert.ok(!miss.success && miss.type === "timing");
  }
  // The first speed above one shortens four seconds by two ulps.
  const duration: number = 4 - 2 * Number.EPSILON;
  const bracket: ReturnType<typeof realizePathTiming> = realizePathTiming(path.value, { duration });
  assert.ok(bracket.success && nclose(bracket.value.duration, 4, 0));
  const [a, b] = bracket.value.bracket;
  assert.ok(a < b && ((a + b) / 2 === a || (a + b) / 2 === b));
  const late: ReturnType<typeof realizePathTiming> =
    realizePathTiming(path.value, { duration, deadline: duration });
  assert.ok(!late.success && late.type === "deadline");
  assert.ok(!realizePathTiming(path.value, { duration, exact: true }).success);
  assert.ok(!realizePathTiming(path.value, { duration, pins: [[1, duration / 2]] }).success);
});

test("controllability accounts for both boundaries and terminal acceleration", () => {
  const fast: ReturnType<typeof preparePathTiming> = preparePathTiming([knot(0), knot(1)], 12, 12);
  assert.ok(fast.success && nclose(fast.value.minimum, 1 / 12, 0));
  for (const [a, b] of [[-1, 0], [0, -1], [3, 0], [0, 3], [20, 21], [0, 0]])
    assert.ok(!preparePathTiming([knot(0), knot(1)], a, b).success);
  const stop: IPathKnot = {
    ...knot(1), limits: [{ tangent: 1, curvature: 0, minimum: 0, maximum: 0 }],
  };
  assert.ok(!preparePathTiming([knot(0), stop], 2, 0).success);
  const free: ReturnType<typeof preparePathTiming> =
    preparePathTiming([knot(0), knot(1), knot(2)], 0, 0);
  assert.ok(free.success && free.value.maximum === Infinity);
  assert.ok(realizePathTiming(free.value, { duration: 50 }).success);
});
