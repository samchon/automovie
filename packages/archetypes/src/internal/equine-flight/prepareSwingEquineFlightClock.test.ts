import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineFlightClockAim } from "./IEquineFlightClockAim";
import { prepareSwingEquineFlightClock } from "./prepareSwingEquineFlightClock";

function state(translation: IAutoMovieVector3, yaw: number = 0): AutoMovieArchetypeTrajectory.IState {
  return {
    distance: translation.z,
    speed: 5,
    progress: translation.z,
    curvature: 0,
    reverse: false,
    placement: {
      translation,
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw),
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

function near(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) < 1e-12;
}

describe("prepareSwingEquineFlightClock", (): void => {
  const lifted = state({ x: 0, y: 0, z: 0 });
  const landed = state({ x: 0, y: 0, z: 2 });
  const quarter = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);

  test("reads its two goals once, at liftoff and at touchdown", (): void => {
    const asked: number[] = [];
    prepareSwingEquineFlightClock(
      (_: AutoMovieArchetypeTrajectory.IState, amount: number): IEquineFlightClockAim => {
        asked.push(amount);
        return { z: 1 };
      },
      lifted,
      landed,
    );
    assert.deepEqual(asked, [0, 1]);
  });

  test("carries the hoof between its body-frame ends while the body flies above the floor", (): void => {
    const swing = prepareSwingEquineFlightClock(
      (_: AutoMovieArchetypeTrajectory.IState, amount: number): IEquineFlightClockAim =>
        amount === 0 ? { x: 0.25, z: 0.5 } : { x: 0.25, z: 1.5, orientation: quarter },
      lifted,
      landed,
    );
    const aim = swing(state({ x: 0, y: 0.5, z: 1 }), 0.5);
    assert.equal(aim.x, 0.25);
    assert.equal(aim.z, 1);
    assert.ok(aim.surface !== undefined && near(aim.surface.point.y, 0));
    // Halfway from no turn to a quarter turn about +Y.
    assert.ok(aim.orientation !== undefined && near(aim.orientation.y, Math.sin(Math.PI / 8)));
  });

  test("lifts the hoof onto the world floor when the body sinks below its swing", (): void => {
    const swing = prepareSwingEquineFlightClock(
      (_: AutoMovieArchetypeTrajectory.IState, amount: number): IEquineFlightClockAim => ({ z: amount === 0 ? 0.5 : 1.5 }),
      lifted,
      landed,
    );
    const aim = swing(state({ x: 0, y: -0.25, z: 1 }), 0.5);
    // The floor sits 0.25 m above the sunken body's origin.
    assert.ok(aim.surface !== undefined && near(aim.surface.point.y, 0.25));
    assert.equal(aim.x, undefined);
    assert.ok(near(aim.z, 1));
  });

  test("keeps the floor level in the world as the body turns about it", (): void => {
    const swing = prepareSwingEquineFlightClock(
      (_: AutoMovieArchetypeTrajectory.IState, amount: number): IEquineFlightClockAim => ({ z: amount === 0 ? 0.5 : 1.5 }),
      lifted,
      landed,
    );
    const aim = swing(state({ x: 0, y: 0.25, z: 1 }, 90), 0);
    assert.ok(aim.surface !== undefined);
    // The world's up seen from a body turned about +Y is still its up.
    assert.ok(near(aim.surface.normal.y, 1));
  });
});
