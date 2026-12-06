import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { cross } from "./cross";
import { vector } from "./vector";

function plain(v: ReturnType<typeof cross>): number[] {
  return v.map((p) => roundMotionKeyFraction(p));
}

describe("cross", () => {
  test("follows the right-hand rule on the basis", () => {
    assert.deepEqual(plain(cross(vector({ x: 1, y: 0, z: 0 }), vector({ x: 0, y: 1, z: 0 }))), [0, 0, 1]);
    assert.deepEqual(plain(cross(vector({ x: 0, y: 1, z: 0 }), vector({ x: 1, y: 0, z: 0 }))), [0, 0, -1]);
  });

  test("is perpendicular to both operands and vanishes for parallel ones", () => {
    assert.deepEqual(plain(cross(vector({ x: 1, y: 2, z: 3 }), vector({ x: 4, y: 5, z: 6 }))), [-3, 6, -3]);
    assert.deepEqual(plain(cross(vector({ x: 1, y: 2, z: 3 }), vector({ x: -2, y: -4, z: -6 }))), [0, 0, 0]);
  });
});
