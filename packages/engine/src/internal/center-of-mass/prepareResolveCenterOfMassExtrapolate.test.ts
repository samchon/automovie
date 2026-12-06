import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolveCenterOfMassExtrapolate } from "./prepareResolveCenterOfMassExtrapolate";
import type { IAutoMovieVector3 } from "@automovie/interface";

describe("prepareResolveCenterOfMassExtrapolate", (): void => {
  test("adds the velocity over the pendulum frequency sqrt(g / l)", (): void => {
    // l = 1, g = 4: omega = 2, so the offset is half the velocity.
    const extrapolate = prepareResolveCenterOfMassExtrapolate(1, 4);
    assert.deepEqual(extrapolate({ x: 1, y: 1, z: 1 }, { x: 2, y: 0, z: -2 }), { x: 2, y: 1, z: 0 });
  });

  test("keeps a still centre of mass in place", (): void => {
    const extrapolate = prepareResolveCenterOfMassExtrapolate(0.9);
    assert.deepEqual(extrapolate({ x: 0.1, y: 0.9, z: -0.2 }, { x: 0, y: 0, z: 0 }), { x: 0.1, y: 0.9, z: -0.2 });
  });

  test("refuses a nonpositive pendulum length when prepared", (): void => {
    assert.throws((): unknown => prepareResolveCenterOfMassExtrapolate(0, 9.8), /positive length and gravity/);
  });
});


const STANDARD_GRAVITY: number = 9.80665;
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

describe("centre of mass and balance", () => {

  test("extrapolates with the reciprocal frequency and leaves its inputs intact", () => {
    const point: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    const velocity: IAutoMovieVector3 = { x: 0.5, y: -1, z: 2 };
    const extrapolate = prepareResolveCenterOfMassExtrapolate(1, 4);
    assert.deepEqual(extrapolate(point, velocity), { x: 1.25, y: 1.5, z: 4 });
    assert.deepEqual(extrapolate(point, ORIGIN), point);
    assert.deepEqual(point, { x: 1, y: 2, z: 3 });
    assert.deepEqual(velocity, { x: 0.5, y: -1, z: 2 });
    assert.deepEqual(
      prepareResolveCenterOfMassExtrapolate(STANDARD_GRAVITY)(
        point,
        velocity,
      ),
      { x: 1.5, y: 1, z: 5 },
    );
    assert.throws(
      () => prepareResolveCenterOfMassExtrapolate(0),
      /positive length and gravity/,
    );
  });
});
