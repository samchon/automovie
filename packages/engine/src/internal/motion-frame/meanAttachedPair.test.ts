import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { meanAttachedPair } from "./meanAttachedPair";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const quarterY = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

describe("meanAttachedPair", () => {
  test("averages two rotations with equal weight to the midway rotation (Markley 2007, Eq. 18)", () => {
    const mean = meanAttachedPair(identity, 0.5, quarterY, 0.5)!;
    const sign: number = Math.sign(mean.w);
    assert.ok(Math.abs(sign * mean.y - Math.sin(Math.PI / 8)) < 1e-15);
    assert.ok(Math.abs(sign * mean.w - Math.cos(Math.PI / 8)) < 1e-15);
  });

  test("ignores the sign of either quaternion", () => {
    const flipped = meanAttachedPair(identity, 0.5, { x: 0, y: -Math.SQRT1_2, z: 0, w: -Math.SQRT1_2 }, 0.5)!;
    assert.ok(Math.abs(Math.abs(flipped.w) - Math.cos(Math.PI / 8)) < 1e-15);
  });

  test("returns the weighted one alone and leaves an exact tie between opposed rotations undecided", () => {
    assert.deepEqual(meanAttachedPair(quarterY, 1, identity, 0), quarterY);
    assert.equal(meanAttachedPair(identity, 0.5, { x: 0, y: 1, z: 0, w: 0 }, 0.5), undefined);
  });
});
