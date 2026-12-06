import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { STILL } from "./STILL";
import { prepareTurnRate } from "./prepareTurnRate";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const quarterY = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

describe("prepareTurnRate", () => {
  test("reads a quarter turn about +Y over 2 s as π/4 rad/s about +Y", () => {
    const rate = prepareTurnRate(2)(identity, quarterY);
    assert.ok(Math.abs(rate.y - Math.PI / 4) < 1e-15);
    assert.equal(rate.x, 0);
    assert.equal(rate.z, 0);
  });

  test("takes the shorter way round for the antipodal quaternion of the target", () => {
    const rate = prepareTurnRate(1)(identity, { x: 0, y: -Math.SQRT1_2, z: 0, w: -Math.SQRT1_2 });
    assert.ok(Math.abs(rate.y - Math.PI / 2) < 1e-15);
  });

  test("reads the turn in world axes: to · from^-1", () => {
    const rate = prepareTurnRate(1)(quarterY, { x: 0, y: 1, z: 0, w: 0 });
    assert.ok(Math.abs(rate.y - Math.PI / 2) < 1e-14);
  });

  test("returns a fresh still vector for no turn", () => {
    const rate = prepareTurnRate(1)(quarterY, quarterY);
    assert.deepEqual(rate, { x: 0, y: 0, z: 0 });
    assert.notEqual(rate, STILL);
  });
});
