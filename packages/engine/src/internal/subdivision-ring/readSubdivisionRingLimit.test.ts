import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readSubdivisionRingLimit } from "./readSubdivisionRingLimit";
import { subdivisionRingEigenbasis } from "./subdivisionRingEigenbasis";

// Regular valence-4 ring on z = x^2 + y^2: edges on the axes, diagonals between them, counter-clockwise.
const paraboloid = (sharpness: number[] = [0, 0, 0, 0]) => ({
  centre: [0, 0, 0],
  edges: [1, 0, 1, 0, 1, 1, -1, 0, 1, 0, -1, 1],
  diagonals: [1, 1, 2, -1, 1, 2, -1, -1, 2, 1, -1, 2],
  sharpness,
});
const near = (actual: readonly number[], expected: readonly number[], tolerance: number = 1e-15): void =>
  assert.ok(actual.length === expected.length && actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) <= tolerance), actual + " vs " + expected);

describe("readSubdivisionRingLimit", () => {
  test("uses the smooth mask with one normal for every face when no edge is sharp", () => {
    const limit = readSubdivisionRingLimit(paraboloid(), 0, subdivisionRingEigenbasis);
    near(limit.position, [0, 0, 2 / 3]);
    near(limit.normals[0]!, [0, 0, 1], 1e-12);
    assert.deepEqual(limit.sectors, [0, 0, 0, 0]);
  });

  test("places a crease vertex by (1, 4, 1) / 6 and splits its faces into two sectors", () => {
    const limit = readSubdivisionRingLimit(paraboloid([10, 0, 10, 0]), 0, subdivisionRingEigenbasis);
    near(limit.position, [0, 0, 1 / 3]);
    assert.deepEqual([limit.normals.length, limit.sectors], [2, [0, 0, 1, 1]]);
  });

  test("pins a corner of three or more sharp edges and gives each sector its own normal", () => {
    const limit = readSubdivisionRingLimit(paraboloid([10, 10, 10, 0]), 0, subdivisionRingEigenbasis);
    assert.deepEqual([limit.position, limit.normals.length, limit.sectors], [[0, 0, 0], 3, [0, 1, 2, 2]]);
    for (const normal of limit.normals) assert.ok(Math.abs(Math.hypot(...normal) - 1) <= 1e-15);
  });

  test("orients a dart normal by the ring's winding", () => {
    const flat = { centre: [0, 0, 0], edges: [1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1, 0], diagonals: [1, 1, 0, -1, 1, 0, -1, -1, 0, 1, -1, 0], sharpness: [10, 0, 0, 0] };
    const limit = readSubdivisionRingLimit(flat, 0, subdivisionRingEigenbasis);
    near(limit.normals[0]!, [0, 0, 1], 1e-12);
    assert.ok(Math.abs(limit.position[2]!) <= 1e-15);
  });

  test("refuses a vertex of fewer than three edges with at most one sharp", () => {
    const thin = { centre: [0, 0, 0], edges: [1, 0, 0, 0, 1, 0], diagonals: [1, 1, 0], sharpness: [0, 0] };
    assert.throws(() => readSubdivisionRingLimit(thin, 7, subdivisionRingEigenbasis), /vertex 7 is undefined/);
  });
});
