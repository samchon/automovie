import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareSubdivisionRingEigenbasis } from "./prepareSubdivisionRingEigenbasis";

// Regular valence-4 ring on z = x^2 + y^2: edges on the axes, diagonals between them, counter-clockwise.
const paraboloid = (sharpness: number[] = [0, 0, 0, 0]) => ({
  centre: [0, 0, 0],
  edges: [1, 0, 1, 0, 1, 1, -1, 0, 1, 0, -1, 1],
  diagonals: [1, 1, 2, -1, 1, 2, -1, -1, 2, 1, -1, 2],
  sharpness,
});
const near = (actual: readonly number[], expected: readonly number[], tolerance: number = 1e-15): void =>
  assert.ok(actual.length === expected.length && actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) <= tolerance), actual + " vs " + expected);

describe("prepareSubdivisionRingEigenbasis", () => {
  test("converges to the B-spline limit and level tangents at a smooth regular vertex", () => {
    const basis = prepareSubdivisionRingEigenbasis([0, 0, 0, 0], 4)(paraboloid());
    near(basis.limit, [0, 0, 2 / 3], 1e-12);
    for (const tangent of basis.tangents) assert.ok(Math.abs(tangent[2]!) <= 1e-12, "tangent " + tangent);
    const normal: number = basis.tangents[0]![0]! * basis.tangents[1]![1]! - basis.tangents[0]![1]! * basis.tangents[1]![0]!;
    assert.ok(Math.abs(normal) > 1e-3);
  });

  test("limits a lifted centre on a flat ring to 4/9 with tangents in the plane", () => {
    // The regular limit mask (n^2 v + 4 sum e + sum f) / (n (n + 5)) at n = 4
    // weighs the centre 16/36.
    const ring = {
      centre: [0, 0, 1],
      edges: [1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1, 0],
      diagonals: [1, 1, 0, -1, 1, 0, -1, -1, 0, 1, -1, 0],
      sharpness: [0, 0, 0, 0],
    };
    const basis = prepareSubdivisionRingEigenbasis(ring.sharpness, 4)(ring);
    assert.ok(Math.hypot(basis.limit[0]!, basis.limit[1]!, basis.limit[2]! - 4 / 9) <= 1e-12);
    const [first, second] = basis.tangents;
    assert.ok(Math.abs(first![2]!) <= 1e-9 && Math.abs(second![2]!) <= 1e-9);
    assert.ok(Math.abs(first![0]! * second![1]! - first![1]! * second![0]!) > 1e-9);
  });

  test("reads the limit of a crease vertex by the (1, 4, 1) / 6 rule", () => {
    const basis = prepareSubdivisionRingEigenbasis([10, 0, 10, 0], 4)(paraboloid([10, 0, 10, 0]));
    near(basis.limit, [0, 0, 1 / 3], 1e-12);
  });
});
