import { AutoMovieEngineGravity } from "@automovie/engine";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { leanTrajectoryArchetype } from "./leanTrajectoryArchetype";

// At most eight rounded operations, the radian conversion included.
const ANGLE_ROUNDING: number = 16 * Number.EPSILON;

test("leans 45 degrees into a turn whose lateral acceleration equals gravity, and back when reversing", (): void => {
  // 2 m/s on a curvature of g / 4 turns at v^2 kappa = g.
  const state: AutoMovieArchetypeTrajectory.IState = {
    distance: 0,
    speed: 2,
    progress: 0,
    curvature: AutoMovieEngineGravity.STANDARD / 4,
    reverse: false,
    placement: {
      translation: { x: 2, y: 3, z: 4 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  assert.ok(nclose(leanTrajectoryArchetype(state), 45, 45 * ANGLE_ROUNDING));
  assert.ok(nclose(leanTrajectoryArchetype({ ...state, reverse: true }), -45, 45 * ANGLE_ROUNDING));
  assert.equal(leanTrajectoryArchetype({ ...state, curvature: 0 }), 0);
});
