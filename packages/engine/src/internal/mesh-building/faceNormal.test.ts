import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { faceNormal } from "./faceNormal";

const near = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): boolean => Math.abs(a.x - b.x) <= 1e-15 && Math.abs(a.y - b.y) <= 1e-15 && Math.abs(a.z - b.z) <= 1e-15;
const v = (x: number, y: number, z: number) => ({ x, y, z });

describe("faceNormal", () => {
  test("is the unit normal of a counter-clockwise face", () => {
    assert.ok(near(faceNormal([v(0, 0, 0), v(2, 0, 0), v(2, 2, 0), v(0, 2, 0)], 0), v(0, 0, 1)));
    assert.ok(near(faceNormal([v(0, 0, 0), v(0, 2, 0), v(2, 2, 0), v(2, 0, 0)], 0), v(0, 0, -1)));
  });

  test("skips a straight first corner and refuses a face enclosing no area", () => {
    assert.ok(near(faceNormal([v(1, 0, 0), v(2, 0, 0), v(2, 1, 0), v(0, 1, 0), v(0, 0, 0)], 0), v(0, 0, 1)));
    assert.throws(() => faceNormal([v(0, 0, 0), v(1, 1, 1), v(2, 2, 2)], 3), /face\[3\] encloses no area/);
  });
});
