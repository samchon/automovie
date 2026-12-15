import assert from "node:assert/strict";
import { test } from "vitest";

import { searchHumanArmPlannedAxis } from "./searchHumanArmPlannedAxis";

test("reads each distinct family value once in preference order", (): void => {
  const tried: number[] = [];
  const found: ReturnType<typeof searchHumanArmPlannedAxis<number>> =
    searchHumanArmPlannedAxis(
      { values: [0, 0, -0, 1, 1, 0, 2, 3], unit: "turn" },
      (value: number): number | undefined => {
        tried.push(value);
        return value === 2 ? value : undefined;
      },
    );
  assert.deepEqual(tried, [-0, 1, 2]);
  assert.equal(found.lays, 3);
  assert.equal(found.value, 2);
});

test("stops at adjacent representable angles when refinement cannot advance", (): void => {
  const found: ReturnType<typeof searchHumanArmPlannedAxis<number>> =
    searchHumanArmPlannedAxis(
      { from: 1, to: 1 + Number.EPSILON, resolution: Number.EPSILON / 2, unit: "deg" },
      (value: number): number | undefined => value > 1 ? value : undefined,
    );
  assert.equal(found.lays, 1);
  assert.equal(found.value, 1 + Number.EPSILON);
});

test("the caller already evaluated the only roll on a pinned axis", () => {
  for (const roll of [-90, 0, 45, 180]) {
    const found = searchHumanArmPlannedAxis(
      { from: roll, to: roll, unit: "deg", resolution: 1 },
      () => assert.fail("a pinned camera cannot change roll"),
    );
    assert.deepEqual(found, { lays: 0 });
  }
});
