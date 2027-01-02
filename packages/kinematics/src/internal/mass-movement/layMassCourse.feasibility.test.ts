import assert from "node:assert/strict";
import { test } from "vitest";

import { moveCommonMasses } from "./moveCommonMasses";

test("mass-course feasibility dynamics are excluded from Kinematics", (): void => {
  const answer = moveCommonMasses({
    gravity: { x: 0, y: -9.80665, z: 0 },
    groups: [],
    holds: [],
    tolerance: 1e-3,
  });
  assert.equal(answer.success, false);
  if (!answer.success) assert.equal(answer.errors[0]?.kind, "uncalculated");
});
