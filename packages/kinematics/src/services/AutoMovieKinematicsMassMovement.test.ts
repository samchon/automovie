import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMassMovement } from "./AutoMovieKinematicsMassMovement";

describe("AutoMovieKinematicsMassMovement.move (excluded simulation)", (): void => {
  test("rejects mass-movement dynamics with an uncalculated finding and empty mass records", (): void => {
    const answer = AutoMovieKinematicsMassMovement.move({
      gravity: { x: 0, y: -9.80665, z: 0 },
      groups: [
        {
          bodies: Int32Array.of(0),
          phases: [
            {
              phase: 0,
              interval: { start: 0, end: 1 },
              mass: 10,
              contacts: [],
              applied: [],
              inner: null,
            },
          ],
          start: { centre: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
          end: null,
          wishes: [],
        },
      ],
      holds: [],
      tolerance: 1e-3,
    });
    assert.equal(answer.success, false);
    if (!answer.success) assert.equal(answer.errors[0]?.kind, "uncalculated");
    assert.equal(answer.value.groups.length, 1);
    assert.deepEqual(answer.value.groups[0]?.masses, []);
    assert.equal(answer.value.groups[0]?.missed.length, 0);
  });
});
