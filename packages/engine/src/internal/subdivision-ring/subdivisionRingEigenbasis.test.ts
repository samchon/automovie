import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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

describe("subdivisionRingEigenbasis", () => {
  test("takes the face count from the ring's diagonals", () => {
    near(subdivisionRingEigenbasis(paraboloid()).limit, [0, 0, 2 / 3], 1e-12);
    // An open fan of three faces between four edges, the boundary edges creased.
    const open = { centre: [0, 0, 0], edges: [1, 0, 1, 0, 1, 1, -1, 0, 1, 0, -1, 1], diagonals: [1, 1, 2, -1, 1, 2, -1, -1, 2], sharpness: [10, 0, 0, 10] };
    near(subdivisionRingEigenbasis(open).limit, [1 / 6, -1 / 6, 1 / 3], 1e-12);
  });
});
