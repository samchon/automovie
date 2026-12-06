import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionOrbit } from "../../motion/AutoMovieEngineMotionOrbit";
import { prepareKeplerOrbit } from "./prepareKeplerOrbit";

describe("prepareKeplerOrbit", () => {
  it("keeps a circular radius and returns after its independently computed period", () => {
    const orbit = prepare({ ...CIRCLE, inclination: 51.6, node: 30, anomaly: 10 }, 2);
    const period = 2 * Math.PI * Math.sqrt(RADIUS ** 3 / MU);
    near(orbit.period, period, 1e-12 * period);
    for (const elapsed of [period / 2, 0, period / 4])
      near(length(orbit.at(2 + elapsed).transform.position), RADIUS, 1e-6);
    const start = orbit.at(2).transform.position;
    const end = orbit.at(2 + period).transform.position;
    near(Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z), 0, 1e-5);

    const held = orbit.at(1);
    assert.deepEqual(held.transform.position, start);
    assert.equal(length(held.velocity), 0);
    assert.equal(length(held.acceleration), 0);
    assert.equal(length(held.angularVelocity), 0);
    held.transform.position.x = 0;
    assert.deepEqual(orbit.at(1).transform.position, start);
  });

  it("schedules the ellipse's periapsis and apoapsis half a period apart", () => {
    const orbit = prepare(ELLIPSE);
    const [nearPoint, farPoint] = orbit.instants;
    assert.ok(nearPoint && farPoint);
    assert.equal(nearPoint.label, "periapsis1");
    assert.equal(farPoint.label, "apoapsis1");
    near(farPoint.time - nearPoint.time, Math.PI * Math.sqrt(RADIUS ** 3 / MU), 1e-9);
    near(orbit.periapsis, RADIUS * 0.7, 1e-6);
    near(orbit.apoapsis, RADIUS * 1.3, 1e-6);
    near(length(orbit.at(nearPoint.time).transform.position), RADIUS * 0.7, 1e-6);
    near(length(orbit.at(farPoint.time).transform.position), RADIUS * 1.3, 1e-6);
  });

  it("reads Kepler's equation, vis-viva, gravity and heading from an inclined ellipse", () => {
    const orbit = prepare(ELLIPSE);
    const periapsis = orbit.instants[0]!.time;
    const motion = Math.sqrt(MU / RADIUS ** 3);
    const turn = 2 * Math.PI;
    for (const t of [4000, 0, 9000, 1234.5, 100]) {
      const frame = orbit.at(t);
      const p = frame.transform.position;
      const v = frame.velocity;
      const r = length(p);
      const speed = length(v);
      near(speed ** 2, MU * (2 / r - 1 / RADIUS), 1e-9 * speed ** 2);

      const radial = (p.x * v.x + p.y * v.y + p.z * v.z) / r;
      const eccentric = Math.sign(radial) * Math.acos((1 - r / RADIUS) / 0.3);
      const mean = eccentric - 0.3 * Math.sin(eccentric);
      const remainder = (((mean - motion * (t - periapsis)) % turn + 3 * Math.PI) % turn) - Math.PI;
      near(remainder, 0, 1e-7);

      const { x, y, z, w } = frame.transform.rotation;
      const ahead = { x: 2 * (x * z + w * y), y: 2 * (y * z - w * x), z: 1 - 2 * (x * x + y * y) };
      near((ahead.x * v.x + ahead.y * v.y + ahead.z * v.z) / speed, 1, 1e-12);
      const g = MU / r ** 3;
      for (const axis of ["x", "y", "z"] as const)
        near(frame.acceleration[axis], -g * p[axis], 1e-12 * g * r);
    }
  });

  it("reads the hyperbolic flyby and holds no finite period or apoapsis", () => {
    const a = -1e7;
    const orbit = prepare({ ...CIRCLE, semiMajor: a, eccentricity: 1.5, inclination: 10, anomaly: -60 });
    assert.equal(orbit.period, Infinity);
    assert.equal(orbit.apoapsis, Infinity);
    const flyby = orbit.instants[0];
    assert.ok(flyby);
    near(length(orbit.at(flyby.time).transform.position), a * (1 - 1.5), 1e-4);
    for (const t of [0, flyby.time / 2, flyby.time * 3]) {
      const frame = orbit.at(t);
      const r = length(frame.transform.position);
      const speed = length(frame.velocity);
      near(speed ** 2, MU * (2 / r - 1 / a), 1e-9 * speed ** 2);
    }
  });

  it("refuses invalid eccentricity, signs and a hyperbolic asymptote at their axes", () => {
    const cases: [Partial<AutoMovieEngineMotionOrbit.IElements>, string][] = [
      [{ eccentricity: 1 }, "elements.eccentricity"],
      [{ eccentricity: -0.1 }, "elements.eccentricity"],
      [{ semiMajor: -RADIUS }, "elements.semiMajor"],
      [{ eccentricity: 2 }, "elements.semiMajor"],
      [{ semiMajor: -RADIUS, eccentricity: 2, anomaly: 130 }, "elements.anomaly"],
    ];
    for (const [elements, axis] of cases) {
      const result = prepareKeplerOrbit({ elements: { ...CIRCLE, ...elements }, epoch: 0, mu: MU });
      assert.ok(!result.success);
      assert.equal(result.axis, axis);
    }
  });
});

const MU = 3.986004418e14;
const RADIUS = 6.778e6;
const CIRCLE: AutoMovieEngineMotionOrbit.IElements = {
  semiMajor: RADIUS,
  eccentricity: 0,
  inclination: 0,
  node: 0,
  periapsis: 0,
  anomaly: 0,
};
const ELLIPSE: AutoMovieEngineMotionOrbit.IElements = {
  ...CIRCLE,
  eccentricity: 0.3,
  inclination: 40,
  node: 120,
  periapsis: 75,
  anomaly: 200,
};

function prepare(
  elements: AutoMovieEngineMotionOrbit.IElements,
  epoch: number = 0,
): AutoMovieEngineMotionOrbit.IOrbitPlan {
  const result = prepareKeplerOrbit({ elements, epoch, mu: MU });
  assert.ok(result.success);
  return result.value;
}

function near(actual: number, expected: number, tolerance: number): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} within ${tolerance} of ${expected}`);
}

function length(vector: IAutoMovieVector3): number {
  return Math.hypot(vector.x, vector.y, vector.z);
}
