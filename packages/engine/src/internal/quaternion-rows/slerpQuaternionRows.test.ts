import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { slerpQuaternionRows } from "./slerpQuaternionRows";

describe("slerpQuaternionRows", () => {
  const s: number = Math.SQRT1_2;
  const eighth: number = Math.PI / 8;

  test("halves a quarter turn about Z along the great arc", () => {
    const out: number[] = [7, 7, 7, 7, 7];
    slerpQuaternionRows([9, 0, 0, 0, 1], 1, [0, 0, s, s], 0, 0.5, out, 1);
    assert.equal(out[0], 7);
    assert.equal(out[1], 0);
    assert.equal(out[2], 0);
    assert.ok(Math.abs(out[3]! - Math.sin(eighth)) <= 1e-15);
    assert.ok(Math.abs(out[4]! - Math.cos(eighth)) <= 1e-15);
  });

  test("takes the shorter arc when the end's sign is flipped", () => {
    const out: Float64Array = new Float64Array(4);
    slerpQuaternionRows([0, 0, 0, 1], 0, [-0, -0, -s, -s], 0, 0.5, out, 0);
    assert.ok(Math.abs(out[2]! - Math.sin(eighth)) <= 1e-15);
    assert.ok(Math.abs(out[3]! - Math.cos(eighth)) <= 1e-15);
  });

  test("bisects a nearly equal pair onto the unit sphere", () => {
    // The normalized chord midpoint of two unit quaternions bisects their angle.
    const angle: number = 0.02;
    const end: number[] = [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)];
    const out: Float64Array = new Float64Array(4);
    slerpQuaternionRows([0, 0, 0, 1], 0, end, 0, 0.5, out, 0);
    assert.ok(Math.abs(out[2]! - Math.sin(angle / 4)) <= 1e-15);
    assert.ok(Math.abs(out[3]! - Math.cos(angle / 4)) <= 1e-15);
  });

  test("returns the start at t = 0 and the end at t = 1", () => {
    const out: Float64Array = new Float64Array(4);
    slerpQuaternionRows([0, 0, 0, 1], 0, [0, s, 0, s], 0, 0, out, 0);
    assert.deepEqual([...out], [0, 0, 0, 1]);
    slerpQuaternionRows([0, 0, 0, 1], 0, [0, s, 0, s], 0, 1, out, 0);
    assert.ok(Math.abs(out[1]! - s) <= 1e-15);
    assert.ok(Math.abs(out[3]! - s) <= 1e-15);
  });
});
