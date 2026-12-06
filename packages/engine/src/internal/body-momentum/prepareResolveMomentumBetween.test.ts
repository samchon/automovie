import type { IAutoMovieCombinePhysicalMassProperties, IAutoMovieQuaternion, IAutoMovieResolveCenterOfMass, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolveMomentumBetween } from "./prepareResolveMomentumBetween";

const MODEL: IAutoMovieResolveCenterOfMass.IModel = { mass: 4, segments: [] };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function part(x: number, y: number, rotation: IAutoMovieQuaternion = IDENTITY): IAutoMovieCombinePhysicalMassProperties.IPart {
  return { mass: 2, centerOfMass: { x, y, z: 0 }, inertia: { x: 1, y: 2, z: 3 }, inertiaRotation: rotation };
}

function close(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-12, `${axis}: received ${actual[axis]}, expected ${expected[axis]}`);
}

describe("prepareResolveMomentumBetween", () => {
  const resolve = prepareResolveMomentumBetween(MODEL);

  test("measures the centre's midpoint, velocity and linear momentum over the interval", () => {
    const measure = resolve({ centre: { x: 0, y: 0, z: 0 }, parts: [] }, { centre: { x: 2, y: 0, z: 4 }, parts: [] }, 2);
    close(measure.centre, { x: 1, y: 0, z: 2 });
    close(measure.velocity, { x: 1, y: 0, z: 2 });
    close(measure.linear, { x: 4, y: 0, z: 8 });
    close(measure.angular, { x: 0, y: 0, z: 0 });
  });

  test("sums each part's orbital momentum about the midpoint centre", () => {
    // Two parts of mass 2 move oppositely along y at x = +1 and -1: each adds 1 x 1 x 2 about +z.
    const measure = resolve(
      { centre: { x: 0, y: 0, z: 0 }, parts: [part(1, 0), part(-1, 0)] },
      { centre: { x: 0, y: 0, z: 0 }, parts: [part(1, 1), part(-1, -1)] },
      1,
    );
    close(measure.angular, { x: 0, y: 0, z: 4 });
  });

  test("adds a part's spin about its own principal axes", () => {
    // A quarter turn about +z in one second spins at pi / 2 about the axis of moment 3.
    const quarter: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const measure = resolve({ centre: { x: 0, y: 0, z: 0 }, parts: [part(0, 0)] }, { centre: { x: 0, y: 0, z: 0 }, parts: [part(0, 0, quarter)] }, 1);
    assert.ok(Math.abs(measure.angular.z - (3 * Math.PI) / 2) <= 1e-9);
    assert.ok(Math.abs(measure.angular.x) <= 1e-9 && Math.abs(measure.angular.y) <= 1e-9);
  });

  test("refuses an interval that is not positive", () => {
    const body = { centre: { x: 0, y: 0, z: 0 }, parts: [] };
    assert.throws(() => resolve(body, body, 0), /The momentum needs a positive interval, got 0/);
  });
});
