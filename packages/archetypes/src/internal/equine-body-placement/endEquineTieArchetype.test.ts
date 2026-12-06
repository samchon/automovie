import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeEquineTie } from "../../animals/AutoMovieArchetypeEquineTie";
import { endEquineTieArchetype } from "./endEquineTieArchetype";

describe("endEquineTieArchetype", (): void => {
  const phase: AutoMovieArchetypeEquineTie.IPhase = {
    from: 2,
    carry: 0.75,
    wraps: 3,
    wrap: 0.5,
    ring: { x: 0, y: 1.2, z: 0.4 },
    axis: { x: 1, y: 0, z: 0 },
    radius: 0.04,
  };

  test("ends after the carry and every wrap", (): void => {
    // 2 + 0.75 + 3 × 0.5.
    assert.equal(endEquineTieArchetype(phase), 4.25);
  });

  test("ends with the carry when the line takes no wrap", (): void => {
    assert.equal(endEquineTieArchetype({ ...phase, wraps: 0 }), 2.75);
  });
});
