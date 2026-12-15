import assert from "node:assert/strict";
import { test } from "vitest";

import { searchHumanArmPlannedAxis } from "./searchHumanArmPlannedAxis";

test("the caller already evaluated the only roll on a pinned axis", () => {
  for (const roll of [-90, 0, 45, 180]) {
    const found = searchHumanArmPlannedAxis(
      { from: roll, to: roll, unit: "deg", resolution: 1 },
      () => assert.fail("a pinned camera cannot change roll"),
    );
    assert.deepEqual(found, { lays: 0 });
  }
});
