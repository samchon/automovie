import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { limitSubdivisionRing } from "./limitSubdivisionRing";

// Regular valence-4 ring on z = x^2 + y^2: edges on the axes, diagonals between them, counter-clockwise.
const paraboloid = (sharpness: number[] = [0, 0, 0, 0]) => ({
  centre: [0, 0, 0],
  edges: [1, 0, 1, 0, 1, 1, -1, 0, 1, 0, -1, 1],
  diagonals: [1, 1, 2, -1, 1, 2, -1, -1, 2, 1, -1, 2],
  sharpness,
});
const near = (actual: readonly number[], expected: readonly number[], tolerance: number = 1e-15): void =>
  assert.ok(actual.length === expected.length && actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) <= tolerance), actual + " vs " + expected);

describe("limitSubdivisionRing", () => {
  test("reads a dart through the ring eigenbasis", () => {
    // One sharp edge: the eigenbasis limit, which for a planar ring stays in the plane.
    const limit = limitSubdivisionRing({ ...paraboloid([10, 0, 0, 0]), edges: [1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1, 0], diagonals: [1, 1, 0, -1, 1, 0, -1, -1, 0, 1, -1, 0] }, 0);
    assert.ok(Math.abs(limit.position[2]!) <= 1e-15);
    near(limit.normals[0]!, [0, 0, 1], 1e-12);
  });
});
