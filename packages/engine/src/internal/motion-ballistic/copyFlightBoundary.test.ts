import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { copyFlightBoundary } from "./copyFlightBoundary";

describe("copyFlightBoundary", (): void => {
  const state: AutoMovieEngineMotionBallistic.IFlightLegState = {
    position: { x: 1, y: 2, z: 3 },
    velocity: { x: 4, y: 5, z: 6 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    angularVelocity: { x: 7, y: 8, z: 9 },
  };

  test("copies a moving boundary into fresh objects", (): void => {
    const copy = copyFlightBoundary(state, false);
    assert.deepEqual(copy, state);
    assert.notEqual(copy.position, state.position);
    assert.notEqual(copy.velocity, state.velocity);
  });

  test("holds a boundary outside the leg at rest, keeping its pose", (): void => {
    assert.deepEqual(copyFlightBoundary(state, true), {
      position: { x: 1, y: 2, z: 3 },
      velocity: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      angularVelocity: { x: 0, y: 0, z: 0 },
    });
  });

  test("leaves absent attitude channels absent", (): void => {
    const copy = copyFlightBoundary({ position: { x: 0, y: 0, z: 0 }, velocity: { x: 1, y: 0, z: 0 } }, true);
    assert.equal("rotation" in copy, false);
    assert.equal("angularVelocity" in copy, false);
  });
});
