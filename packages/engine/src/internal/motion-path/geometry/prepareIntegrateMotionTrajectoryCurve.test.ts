import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareIntegrateMotionTrajectoryCurve } from "./prepareIntegrateMotionTrajectoryCurve";

const ORIGIN = { ground: 0, x: 1, z: -1, angle: 0.3 };

describe("prepareIntegrateMotionTrajectoryCurve", () => {
  test("advances a straight row along its heading", () => {
    const at = prepareIntegrateMotionTrajectoryCurve({ start: 0, rate: 0, inserted: false }, 0.3)(ORIGIN)(2);
    assert.equal(at.ground, 2);
    assert.ok(nclose(at.x, 1 + 2 * Math.sin(0.3), 1e-15) && nclose(at.z, -1 + 2 * Math.cos(0.3), 1e-15), JSON.stringify(at));
    assert.equal(at.angle, 0.3);
  });

  test("places a constant-curvature row on its circle", () => {
    // kappa = 0.2 over 2 m turns 0.4 rad: the chord in closed form.
    const kappa = 0.2;
    const at = prepareIntegrateMotionTrajectoryCurve({ start: kappa, rate: 0, inserted: false }, 0.3)(ORIGIN)(2);
    const end = 0.3 + kappa * 2;
    assert.ok(nclose(at.x, 1 + (Math.cos(0.3) - Math.cos(end)) / kappa, 1e-14), `${at.x}`);
    assert.ok(nclose(at.z, -1 + (Math.sin(end) - Math.sin(0.3)) / kappa, 1e-14), `${at.z}`);
    assert.ok(nclose(at.angle, end, 1e-15));
  });

  test("continues from a later piece by its own start", () => {
    const shape = { start: 0.1, rate: 0.05, inserted: false };
    const integrate = prepareIntegrateMotionTrajectoryCurve(shape, 0.3);
    const direct = integrate(ORIGIN)(3);
    const split = integrate(integrate(ORIGIN)(1.5))(3);
    assert.ok(nclose(split.x, direct.x, 1e-14) && nclose(split.z, direct.z, 1e-14), `${JSON.stringify(split)} vs ${JSON.stringify(direct)}`);
  });
});
