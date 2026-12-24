import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareSubdivisionRingEigenbasis } from "./prepareSubdivisionRingEigenbasis";
import { prepareSubdivisionRingStep } from "./prepareSubdivisionRingStep";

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

  test("keeps the tangents of a boundary's corner on its two edges, however its one face is lifted", () => {
    // With s = e1 + e2 - 2c, both s and the lift d - c - s of the face halve
    // twice in each step, and the lift takes s / 8 with it. So the two share one
    // eigenvector, which is s, and the face's own point has no part in it. A
    // shared one is found to about the root of the rounding.
    const [first, second] = prepareSubdivisionRingEigenbasis([10, 10], 1)({
      centre: [0, 0, 0],
      edges: [1, 0, 0, 0, 1, 0],
      diagonals: [1, 1, 5],
    }).tangents;
    assert.ok(Math.abs(first![2]!) <= 1e-6 && Math.abs(second![2]!) <= 1e-6, `${first} ${second}`);
    assert.ok(Math.abs(first![0]! * second![1]! - first![1]! * second![0]!) > 1e-3);
  });

  test("finds tangents that a refinement of a crowded dart keeps", () => {
    const count: number = 40;
    const sharpness: number[] = Array.from({ length: count }, (_: unknown, i: number): number => (i === 0 ? 10 : 0));
    const at = (turn: number, radius: number): number[] => {
      const angle: number = (2 * Math.PI * turn) / count;
      return [radius * Math.cos(angle), radius * Math.sin(angle), Math.cos(3 * angle + 1) + angle / 4];
    };
    const ring = {
      centre: [0.1, 0, 0.3],
      edges: Array.from({ length: count }, (_: unknown, i: number): number[] => at(i, 1)).flat(),
      diagonals: Array.from({ length: count }, (_: unknown, i: number): number[] => at(i + 0.5, 1.4)).flat(),
    };
    const read = prepareSubdivisionRingEigenbasis(sharpness, count);
    const [coarse, fine] = [read(ring), read(prepareSubdivisionRingStep(sharpness, count)(ring))];
    near(fine.limit, coarse.limit, 1e-12);
    const cross = (a: readonly number[], b: readonly number[]): number[] => [
      a[1]! * b[2]! - a[2]! * b[1]!,
      a[2]! * b[0]! - a[0]! * b[2]!,
      a[0]! * b[1]! - a[1]! * b[0]!,
    ];
    const length = (a: readonly number[]): number => Math.hypot(...a);
    const [a, b] = coarse.tangents;
    const [c, d] = fine.tangents;
    // The first tangent keeps its direction, and the second stays in the plane of both.
    assert.ok(length(cross(a!, c!)) <= 1e-10 * length(a!) * length(c!), "first");
    const normal: number[] = cross(a!, b!);
    const out: number = normal.reduce((sum: number, x: number, i: number): number => sum + x * d![i]!, 0);
    assert.ok(Math.abs(out) <= 1e-10 * length(normal) * length(d!), "second");
  });
});
