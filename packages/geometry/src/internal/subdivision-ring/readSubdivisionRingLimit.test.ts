import assert from "node:assert/strict";
import { describe, test } from "vitest";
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
    const limit = readSubdivisionRingLimit(paraboloid(), subdivisionRingEigenbasis);
    near(limit.position, [0, 0, 2 / 3]);
    near(limit.normals[0]!, [0, 0, 1], 1e-12);
    assert.deepEqual(limit.sectors, [0, 0, 0, 0]);
  });

  test("places a crease vertex by (1, 4, 1) / 6 and splits its faces into two sectors", () => {
    const limit = readSubdivisionRingLimit(paraboloid([10, 0, 10, 0]), subdivisionRingEigenbasis);
    near(limit.position, [0, 0, 1 / 3]);
    assert.deepEqual([limit.normals.length, limit.sectors], [2, [0, 0, 1, 1]]);
  });

  test("pins a corner of three or more sharp edges and gives each sector its own normal", () => {
    const limit = readSubdivisionRingLimit(paraboloid([10, 10, 10, 0]), subdivisionRingEigenbasis);
    assert.deepEqual([limit.position, limit.normals.length, limit.sectors], [[0, 0, 0], 3, [0, 1, 2, 2]]);
    for (const normal of limit.normals) assert.ok(Math.abs(Math.hypot(...normal) - 1) <= 1e-15);
  });

  test("orients a dart normal by the ring's winding", () => {
    const flat = { centre: [0, 0, 0], edges: [1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1, 0], diagonals: [1, 1, 0, -1, 1, 0, -1, -1, 0, 1, -1, 0], sharpness: [10, 0, 0, 0] };
    const limit = readSubdivisionRingLimit(flat, subdivisionRingEigenbasis);
    near(limit.normals[0]!, [0, 0, 1], 1e-12);
    assert.ok(Math.abs(limit.position[2]!) <= 1e-15);
  });

  test("gives the vertex between two faces its place and the normal of both", () => {
    // A lens: two quads share both edges, one bent above z = 0 and one below.
    const lens = (sharpness: number[]) => ({
      centre: [0, 0, 0], edges: [1, -1, 0, 1, 1, 0], diagonals: [2, 0, 1, 2, 0, -1], sharpness,
    });
    const smooth = readSubdivisionRingLimit(lens([0, 0]), subdivisionRingEigenbasis);
    // (4 C + 4 sum E + sum D) / 14.
    near(smooth.position, [12 / 14, 0, 0]);
    near(smooth.normals[0]!, [-1, 0, 0]);
    assert.deepEqual(smooth.sectors, [0, 0]);
    near(readSubdivisionRingLimit(lens([10, 0]), subdivisionRingEigenbasis).normals[0]!, [-1, 0, 0]);
  });
});
