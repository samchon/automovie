import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IFollowPathSegment } from "./IFollowPathSegment";
import { prepareFollowPathYaws } from "./prepareFollowPathYaws";

function segment(yawDeg: number, from: number, length: number): IFollowPathSegment {
  return { x: 0, z: 0, dirX: 0, dirZ: 1, yawDeg, length, from };
}

// Three 10 m stretches facing 0, 90 and -170 degrees.
const SEGMENTS = [segment(0, 0, 10), segment(90, 10, 10), segment(-170, 20, 10)];

describe("prepareFollowPathYaws", () => {
  test("holds each stretch's yaw without corner windows", () => {
    const yaws = prepareFollowPathYaws(SEGMENTS, [0, 0, 0]);
    assert.deepEqual([yaws[0]!(9.9), yaws[1]!(10), yaws[2]!(29)], [0, 90, -170]);
  });

  test("blends linearly across a corner window on both of its stretches", () => {
    const yaws = prepareFollowPathYaws(SEGMENTS, [5, 2, 0]);
    // The first corner spans arc 8..12 between 0 and 90 degrees.
    assert.equal(yaws[0]!(7.9), 0);
    assert.equal(yaws[0]!(8), 0);
    assert.equal(yaws[0]!(9), 22.5);
    assert.equal(yaws[1]!(10), 45);
    assert.equal(yaws[1]!(11), 67.5);
    assert.equal(yaws[1]!(12), 90);
    // The first window is ignored: the path has no corner before its start.
    assert.equal(yaws[0]!(0), 0);
  });

  test("blends a corner along the shorter arc through 180 degrees", () => {
    const yaws = prepareFollowPathYaws(SEGMENTS, [0, 0, 4]);
    // 90 to -170 turns +100 degrees, through 180, over arc 16..24.
    assert.equal(yaws[1]!(16), 90);
    assert.ok(nclose(yaws[1]!(18), 115, 1e-15));
    assert.ok(nclose(yaws[2]!(20), 140, 1e-15));
    assert.ok(nclose(yaws[2]!(22), 165, 1e-15));
    assert.equal(yaws[2]!(24), -170);
  });
});
