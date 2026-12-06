import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { bankedTrajectoryArchetype } from "./bankedTrajectoryArchetype";

// At most eight rounded operations, the half-angle and radian conversion included.
const ANGLE_ROUNDING: number = 16 * Number.EPSILON;

test("banks about the vehicle's own forward axis under its yaw, holding its track point rigidly", (): void => {
  const state: AutoMovieArchetypeTrajectory.IState = {
    distance: 0,
    speed: 2,
    progress: 0,
    curvature: 0,
    reverse: false,
    placement: {
      translation: { x: 2, y: 3, z: 4 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  // A 90 degree yaw times a 90 degree bank, in vehicle order.
  const bank = bankedTrajectoryArchetype(state, 90);
  assert.ok(qclose(bank.rotation, { x: -1 / 2, y: 1 / 2, z: -1 / 2, w: 1 / 2 }, ANGLE_ROUNDING), JSON.stringify(bank.rotation));
  assert.deepEqual(bank.translation, state.placement.translation);
  assert.deepEqual(bank.scale, { x: 1, y: 1, z: 1 });
});
