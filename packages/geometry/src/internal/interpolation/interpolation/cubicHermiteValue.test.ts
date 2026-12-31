import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { cubicHermiteValue } from "./cubicHermiteValue";

describe("cubicHermiteValue", () => {
  test("keeps the keys at both ends of a two-second segment", () => {
    assert.ok(Math.abs(cubicHermiteValue(3, 5, 9, 7, 2, 0) - 3) <= 1e-12);
    assert.ok(Math.abs(cubicHermiteValue(3, 5, 9, 7, 2, 1) - 9) <= 1e-12);
  });

  test("passes the mean of flat keys at the middle and weighs the outgoing tangent by 1/8 of the span", () => {
    assert.ok(Math.abs(cubicHermiteValue(2, 0, 6, 0, 1, 0.5) - 4) <= 1e-12);
    // h10(1/2) = 1/8, times a tangent of 1 over a two-second span.
    assert.ok(Math.abs(cubicHermiteValue(0, 1, 0, 0, 2, 0.5) - 0.25) <= 1e-12);
  });

  test("reproduces s^3 between keys two seconds apart", () => {
    // f(0) = 0, f'(0) = 0, f(2) = 8, f'(2) = 12; f(1) = 1 at u = 1/2.
    assert.equal(cubicHermiteValue(0, 0, 8, 12, 2, 0.5), 1);
  });

  test("scales the per-second tangents by the span", () => {
    // The line 1 + 2s over one second at s = 1/4.
    assert.equal(cubicHermiteValue(1, 2, 3, 2, 1, 0.25), 1.5);
  });

  test("returns the keys at the segment ends", () => {
    assert.equal(cubicHermiteValue(5, 100, -7, -100, 3, 0), 5);
    assert.equal(cubicHermiteValue(5, 100, -7, -100, 3, 1), -7);
  });

  test("matches the independently expanded polynomial 1.4765625 at 0.5 s for glTF triples", () => {
    // Keys at 0 and 2 s: [inTangent, value, outTangent] = [9, 1, 0.5] and [-0.25, 3, 9].
    const left = { inTangent: 9, value: 1, outTangent: 0.5 };
    const right = { inTangent: -0.25, value: 3, outTangent: 9 };
    assert.equal(cubicHermiteValue(left.value, left.outTangent, right.value, right.inTangent, 2, 0.25), 1.4765625);
    assert.equal(cubicHermiteValue(left.value, left.outTangent, right.value, right.inTangent, 2, 0), 1);
    assert.equal(cubicHermiteValue(left.value, left.outTangent, right.value, right.inTangent, 2, 1), 3);
  });
});
