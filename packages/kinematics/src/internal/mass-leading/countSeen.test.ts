import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";

test("mass-leading contact counting is bypassed because mass movement dynamics are excluded", (): void => {
  const answer = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.80665, z: 0 },
    groups: [],
    holds: [],
    tolerance: 1e-3,
  });
  assert.equal(answer.success, false);
  if (!answer.success) assert.equal(answer.errors[0]?.kind, "uncalculated");
});
