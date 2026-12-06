import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { center } from "./center";
import { vector } from "./vector";

const position = { x: 1, y: 2, z: 3 };
function plain(v: ReturnType<typeof center>): number[] | undefined {
  return v?.map((p) => roundMotionKeyFraction(p));
}

describe("center", () => {
  test("places a zero offset at the pose's position", () => {
    assert.deepEqual(plain(center({ position, rotation: { x: 0, y: 0, z: 0.6, w: 0.8 } }, vector({ x: 0, y: 0, z: 0 }))), [1, 2, 3]);
  });

  test("rotates the offset by the quaternion's represented rotation, normalized exactly", () => {
    // (0, 0, 1, 1) is a quarter turn about z at any scale: x goes to y.
    assert.deepEqual(plain(center({ position, rotation: { x: 0, y: 0, z: 1, w: 1 } }, vector({ x: 1, y: 0, z: 0 }))), [1, 3, 3]);
    assert.deepEqual(plain(center({ position, rotation: { x: 0, y: 0, z: 5, w: 5 } }, vector({ x: 1, y: 0, z: 0 }))), [1, 3, 3]);
    // A half turn about x sends z to -z.
    assert.deepEqual(plain(center({ position, rotation: { x: 1, y: 0, z: 0, w: 0 } }, vector({ x: 0, y: 0, z: 2 }))), [1, 2, 1]);
  });

  test("refuses an overflowing pose and a zero quaternion", () => {
    assert.equal(center({ position: { x: Infinity, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, vector({ x: 1, y: 0, z: 0 })), undefined);
    assert.equal(center({ position, rotation: { x: 0, y: 0, z: 0, w: -Infinity } }, vector({ x: 1, y: 0, z: 0 })), undefined);
    assert.equal(center({ position, rotation: { x: 0, y: 0, z: 0, w: 0 } }, vector({ x: 1, y: 0, z: 0 })), undefined);
  });
});
