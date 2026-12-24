import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { facePlane } from "./facePlane";

const near = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): boolean => Math.abs(a.x - b.x) <= 1e-15 && Math.abs(a.y - b.y) <= 1e-15 && Math.abs(a.z - b.z) <= 1e-15;
const v = (x: number, y: number, z: number) => ({ x, y, z });

const faceNormal = (corners: ReturnType<typeof v>[], face: number) => facePlane(corners, face).normal;

describe("facePlane", () => {
  test("is the unit normal of a counter-clockwise face", () => {
    assert.ok(near(faceNormal([v(0, 0, 0), v(2, 0, 0), v(2, 2, 0), v(0, 2, 0)], 0), v(0, 0, 1)));
    assert.ok(near(faceNormal([v(0, 0, 0), v(0, 2, 0), v(2, 2, 0), v(2, 0, 0)], 0), v(0, 0, -1)));
  });

  test("skips a straight first corner and refuses a face enclosing no area", () => {
    assert.ok(near(faceNormal([v(1, 0, 0), v(2, 0, 0), v(2, 1, 0), v(0, 1, 0), v(0, 0, 0)], 0), v(0, 0, 1)));
    assert.throws(() => faceNormal([v(0, 0, 0), v(1, 1, 1), v(2, 2, 2)], 3), /face\[3\] encloses no area/);
  });

  test("judges a face by its shape at any size", () => {
    for (const s of [1e-6, 1, 1e6]) {
      assert.ok(near(faceNormal([v(0, 0, 0), v(s, 0, 0), v(0, s, 0)], 0), v(0, 0, 1)));
      assert.throws(() => faceNormal([v(0, 0, 0), v(s, s, s), v(2 * s, 2 * s, 2 * s)], 3), /face\[3\] encloses no area/);
    }
  });

  test("finds the normal of a face with a corner that turns back", () => {
    assert.ok(near(faceNormal([v(0, 0, 0), v(2, 1, 0), v(0, 2, 0), v(0.5, 1, 0)], 0), v(0, 0, 1)));
  });

  test("states a larger tilt for a thinner face", () => {
    const at = (thin: number): number =>
      facePlane([v(0, 0, 0), v(1, 0, 0), v(0, thin, 0)], 0).tilt;
    assert.ok(at(1e-6) > 1e5 * at(1));
  });
});
