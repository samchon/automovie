import assert from "node:assert/strict";
import { test } from "vitest";

import { measureMassSupport } from "./measureMassSupport";

test("bounded-support solver equilibrium queries are excluded from Kinematics", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const answer = measureMassSupport.edges({
    mass: 10,
    gravity: { x: 0, y: -9.80665, z: 0 },
    centre: zero,
    acceleration: zero,
    turning: zero,
    force: zero,
    moment: zero,
    contacts: [],
    tolerance: 1e-3,
    loads: false,
  });
  assert.equal(answer.success, false);
  if (!answer.success) assert.equal(answer.errors[0]?.kind, "uncalculated");
});
