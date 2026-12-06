import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readBasisQuaternion } from "./readBasisQuaternion";

const collect = (x: number, y: number, z: number, w: number, context: string, offset: number) => ({
  q: [x, y, z, w],
  context,
  offset,
});

describe("readBasisQuaternion", () => {
  test("reads the identity basis through the trace branch", () => {
    assert.deepEqual(readBasisQuaternion(1, 0, 0, 0, 1, 0, 0, 0, 1, collect, "c"), {
      q: [0, 0, 0, 1],
      context: "c",
      offset: 0,
    });
  });

  test("reads a quarter turn about +Z", () => {
    // Columns +Y, -X, +Z: the trace is 1, so s = 2 sqrt 2 and z = w = sqrt 1/2.
    const read = readBasisQuaternion(0, 1, 0, -1, 0, 0, 0, 0, 1, collect, "c", 3);
    assert.equal(read.q[0], 0);
    assert.equal(read.q[1], 0);
    assert.ok(Math.abs(read.q[2]! - Math.SQRT1_2) <= 2e-16, `${read.q[2]}`);
    assert.ok(Math.abs(read.q[3]! - Math.SQRT1_2) <= 2e-16, `${read.q[3]}`);
    assert.equal(read.offset, 3);
  });

  test("reads half turns through each diagonal branch", () => {
    assert.deepEqual(readBasisQuaternion(1, 0, 0, 0, -1, 0, 0, 0, -1, collect, "c").q, [1, 0, 0, 0]);
    assert.deepEqual(readBasisQuaternion(-1, 0, 0, 0, 1, 0, 0, 0, -1, collect, "c").q, [0, 1, 0, 0]);
    assert.deepEqual(readBasisQuaternion(-1, 0, 0, 0, -1, 0, 0, 0, 1, collect, "c").q, [0, 0, 1, 0]);
  });
});
