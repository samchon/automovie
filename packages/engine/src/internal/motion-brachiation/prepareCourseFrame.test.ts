import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareCourseFrame } from "./prepareCourseFrame";

describe("prepareCourseFrame", () => {
  test("lays plane samples along the course direction under the hold with identity rotation", () => {
    const frame = prepareCourseFrame({ x: 0.6, y: 0, z: 0.8 })({ x: 1, y: 2, z: 3 });
    const sample = frame({ x: 2, y: -1, vx: 1, vy: 2, ax: 3, ay: 4 });
    const p = sample.transform.position;
    assert.ok(nclose(p.x, 2.2, 1e-15) && p.y === 1 && nclose(p.z, 4.6, 1e-15));
    assert.deepEqual(sample.transform.rotation, { x: 0, y: 0, z: 0, w: 1 });
    assert.deepEqual(sample.velocity, { x: 0.6, y: 2, z: 0.8 });
    assert.ok(nclose(sample.acceleration.x, 1.8, 1e-15) && sample.acceleration.y === 4 && nclose(sample.acceleration.z, 2.4, 1e-15));
    assert.deepEqual(sample.angularVelocity, { x: 0, y: 0, z: 0 });
  });

  test("returns a fresh rotation on every sample", () => {
    const frame = prepareCourseFrame({ x: 1, y: 0, z: 0 })({ x: 0, y: 0, z: 0 });
    const a = frame({ x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0 });
    a.transform.rotation.w = 0;
    assert.equal(frame({ x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0 }).transform.rotation.w, 1);
  });
});
