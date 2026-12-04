import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineKinematics } from "../index";

const K = AutoMovieEngineKinematics;
const STANDARD_GRAVITY: number = 9.80665;
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function close(actual: number, expected: number, tolerance = 1e-12): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${expected}, received ${actual}`,
  );
}

describe("centre of mass and balance", () => {
  test("uses the hip-height pendulum model and standard gravity by default", () => {
    assert.equal(K.AUTO_MOVIE_CENTER_OF_MASS_PENDULUM, 1.34);
    close(K.resolveAutoMovieCenterOfMassPendulum(0.9), 1.206);
    assert.equal(K.resolveAutoMovieCenterOfMassPendulum(0), 0);
    assert.equal(K.resolveAutoMovieCenterOfMassFrequency(STANDARD_GRAVITY), 1);
    assert.equal(K.resolveAutoMovieCenterOfMassFrequency(0.25, 1), 2);
    for (const [length, gravity] of [
      [0, 1],
      [-1, 1],
      [1, 0],
    ] as const)
      assert.throws(
        () => K.resolveAutoMovieCenterOfMassFrequency(length, gravity),
        /positive length and gravity/,
      );
  });

  test("extrapolates with the reciprocal frequency and leaves its inputs intact", () => {
    const point: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    const velocity: IAutoMovieVector3 = { x: 0.5, y: -1, z: 2 };
    const extrapolate = K.prepareResolveAutoMovieCenterOfMassExtrapolate(1, 4);
    assert.deepEqual(extrapolate(point, velocity), { x: 1.25, y: 1.5, z: 4 });
    assert.deepEqual(extrapolate(point, ORIGIN), point);
    assert.deepEqual(point, { x: 1, y: 2, z: 3 });
    assert.deepEqual(velocity, { x: 0.5, y: -1, z: 2 });
    assert.deepEqual(
      K.prepareResolveAutoMovieCenterOfMassExtrapolate(STANDARD_GRAVITY)(
        point,
        velocity,
      ),
      { x: 1.5, y: 1, z: 5 },
    );
    assert.throws(
      () => K.prepareResolveAutoMovieCenterOfMassExtrapolate(0),
      /positive length and gravity/,
    );
  });

  test("measures signed horizontal clearance to the support boundary", () => {
    const rim: IAutoMovieVector3[] = [ORIGIN, { x: 2, y: 2, z: 0 }];
    const margin = K.prepareResolveAutoMovieCenterOfMassMargin([
      ...rim,
      { x: 2, y: 0, z: 2 },
      { x: 0, y: -1, z: 2 },
      { x: 1, y: 0, z: 0.5 },
    ]);
    close(margin({ x: 1, y: 100, z: 1 }), 1);
    close(margin({ x: 1, y: 0, z: 2.25 }), -0.25);
    close(margin({ x: 2, y: 0, z: 1 }), 0);
    const segment = K.prepareResolveAutoMovieCenterOfMassMargin(rim);
    close(segment({ x: 1, y: 9, z: 0 }), 0);
    close(segment({ x: 1, y: 0, z: 0.25 }), -0.25);
    assert.throws(
      () => K.prepareResolveAutoMovieCenterOfMassMargin([]),
      /support point/,
    );
  });

  test("classifies absorb, step, and fall from the impulse in a symmetric base", () => {
    const body = { mass: 70, length: 1, reach: 0.5, margin: 0.1, step: 0.4 };
    const support: IAutoMovieVector3[] = [
      { x: -0.1, y: 0, z: -0.1 },
      { x: 0.1, y: 0, z: -0.1 },
      { x: 0.1, y: 0, z: 0.1 },
      { x: -0.1, y: 0, z: 0.1 },
    ];
    const moment = (x: number): AutoMovieEngineKinematics.IBalanceMoment => ({
      centre: { x: 0, y: 1, z: 0 },
      velocity: ORIGIN,
      impulse: { x, y: 0, z: 0 },
      at: { x: 0, y: 1.5, z: 0 },
      support,
    });
    const classify = K.prepareResolveAutoMovieBalanceOutcome(body);
    const frequency = Math.sqrt(STANDARD_GRAVITY);
    // 0.1 m to the support edge, then 0.6 m of possible capture distance.
    const growth = Math.exp(frequency * 0.4);
    const absorb = 7 * frequency;
    const step = 70 * frequency * (0.1 + 0.6 / (growth - 1));
    const still = classify(moment(0));
    assert.deepEqual(
      [still.outcome, still.bounds.absorb, still.bounds.step],
      ["absorb", Infinity, Infinity],
    );
    const impulse = 0.9 * absorb;
    const stable = classify(moment(impulse));
    assert.equal(stable.outcome, "absorb");
    assert.deepEqual(stable.steps, []);
    close(stable.bounds.absorb, absorb, 1e-9);
    close(stable.bounds.step, step, 1e-9);
    close(stable.velocity.x, impulse / 70);
    close(stable.angular.z, -0.5 * impulse);
    const recovery = classify(moment(1.1 * absorb));
    assert.equal(recovery.outcome, "step");
    assert.equal(recovery.steps.length, 1);
    close(recovery.steps[0]!.x, 0.1 + 0.01 * growth);
    const lost = classify(moment(2 * step));
    assert.deepEqual([lost.outcome, lost.steps], ["fall", []]);
    assert.throws(
      () =>
        K.prepareResolveAutoMovieBalanceOutcome({ ...body, mass: 0 })(
          moment(1),
        ),
      /positive mass/,
    );
    assert.throws(
      () => classify({ ...moment(1), support: [] }),
      /support point/,
    );
  });

  test("draws the support hull and flags a centre outside it", () => {
    const mark = K.prepareMarkAutoMovieBalance("actor");
    const support: IAutoMovieVector3[] = [
      ORIGIN,
      { x: 2, y: 0, z: 0 },
      { x: 0, y: 0, z: 2 },
      { x: 0.25, y: 0, z: 0.25 },
    ];
    const [point, boundary] = mark({ x: 0.5, y: 1, z: 0.5 }, support);
    assert.deepEqual(
      [point?.path, point?.kind, point?.color, point?.flagged],
      ["actor/com", "com", 0x6b8e23, false],
    );
    assert.equal(boundary?.path, "actor/support");
    assert.equal(boundary?.shape.type, "polyline");
    assert.equal(boundary.shape.closed, true);
    assert.equal(boundary.shape.points.length, 9);
    assert.equal(mark({ x: 2, y: 1, z: 2 }, support)[0]?.flagged, true);
    assert.equal(mark(ORIGIN, support.slice(0, 1))[1]?.shape.type, "points");
    assert.equal(mark(ORIGIN, support.slice(0, 2))[1]?.shape.type, "segments");
    assert.throws(() => mark(ORIGIN, []), /no support point/);
  });
});
