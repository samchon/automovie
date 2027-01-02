import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassSupport } from "./AutoMovieKinematicsMassSupport";

test("support limit queries return uncalculated without friction-cone solving", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const answer = AutoMovieKinematicsMassSupport.measure({
    mass: 20,
    gravity: { x: 0, y: -9.80665, z: 0 },
    centre: { x: 0, y: 0.5, z: 0 },
    acceleration: zero,
    turning: zero,
    force: zero,
    moment: zero,
    contacts: [],
    tolerance: 1e-3,
    loads: true,
  });
  assert.equal(answer.success, false);
  assert.equal(answer.value, null);
  if (!answer.success) assert.equal(answer.errors[0]?.kind, "uncalculated");
});
