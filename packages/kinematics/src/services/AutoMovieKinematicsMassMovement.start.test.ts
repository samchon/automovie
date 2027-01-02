import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassMovement } from "./AutoMovieKinematicsMassMovement";

test("mass-movement start conditions are rejected without dynamics simulation", (): void => {
  const answer = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.80665, z: 0 },
    groups: [
      {
        bodies: Int32Array.of(0),
        phases: [],
        start: { centre: { x: 0, y: 0, z: 0 }, velocity: { x: 1, y: 0, z: 0 } },
        end: { centre: { x: 1, y: 0, z: 0 }, velocity: { x: 1, y: 0, z: 0 } },
        wishes: [],
      },
    ],
    holds: [],
    tolerance: 1e-3,
  });
  assert.equal(answer.success, false);
  if (!answer.success) assert.equal(answer.errors[0]?.kind, "uncalculated");
  assert.deepEqual(answer.value.groups[0]?.masses, []);
});
