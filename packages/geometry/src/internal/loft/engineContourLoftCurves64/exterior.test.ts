import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { exterior } from "./exterior";

describe("exterior", () => {
  test("rotates the list to start at the point farthest from the arc-length centroid", () => {
    // The wire centroid of this 3 × 1 mm right triangle is near (1.29, 0.29):
    // (3, 0) lies 1.73 mm from it, (0, 1) 1.47 mm and the origin 1.32 mm.
    assert.deepEqual(
      exterior([
        [0, 1, 0],
        [0, 0, 0],
        [3, 0, 0],
      ]),
      [
        [3, 0, 0],
        [0, 1, 0],
        [0, 0, 0],
      ],
    );
  });

  test("keeps the order when the first point is already the farthest", () => {
    const points: [number, number, number][] = [
      [3, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ];
    assert.deepEqual(exterior(points), points);
  });

  test("starts off a slit although an end of it lies farthest", () => {
    // A slit joins the corner (10, 0) to a triangular hole at (1, 0), so both occur twice.
    // The wire centroid is near (3.88, 0): the corner lies 6.12 mm from it and (-2, 0) 5.88 mm.
    const ring: [number, number, number][] = [
      [10, 0, 0],
      [0, 3, 0],
      [-2, 0, 0],
      [0, -3, 0],
      [10, 0, 0],
      [1, 0, 0],
      [0, -1, 0],
      [0, 1, 0],
      [1, 0, 0],
    ];
    assert.deepEqual(exterior(ring), [...ring.slice(2), ...ring.slice(0, 2)]);
  });

  test("starts at the farthest point of all where every point is repeated", () => {
    // Two laps of the triangle above have the same wire centroid.
    const lap: [number, number, number][] = [
      [0, 1, 0],
      [0, 0, 0],
      [3, 0, 0],
    ];
    const ring: [number, number, number][] = [...lap, ...lap];
    assert.deepEqual(exterior(ring), [...ring.slice(2), ...ring.slice(0, 2)]);
  });
});
