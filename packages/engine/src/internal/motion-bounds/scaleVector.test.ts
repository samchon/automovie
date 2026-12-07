import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { roundMotionKeyFraction, toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { scaleVector } from "./scaleVector";
import { vector } from "./vector";

describe("scaleVector", () => {
  test("scales every component by the factor", () => {
    const scaled = scaleVector(vector({ x: 1, y: -2, z: 0.25 }), toMotionKeyFraction(-4));
    assert.deepEqual(scaled.map((p) => roundMotionKeyFraction(p)), [-4, 8, -1]);
  });
});
