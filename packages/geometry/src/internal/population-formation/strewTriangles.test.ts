import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { strewTriangles } from "./strewTriangles";

/** Three right triangles apart along +X whose double areas are 1, 6 and 2, with a flat one between them. */
const POINTS: readonly IAutoMovieVector3[] = [
  [0, 0], [1, 0], [0, 1],
  [5, 0], [6, 0], [7, 0],
  [10, 0], [13, 0], [10, 2],
  [20, 0], [22, 0], [20, 1],
].map(([x, z]) => ({ x: x!, y: 0, z: z! }));
const TRIANGLES: readonly number[] = POINTS.map((_, i) => i);

/** Read the point of a ticket, with the same place inside whichever triangle it draws. */
const at = (ticket: number) => (salt: number): number =>
  salt === 0x74726961 ? ticket : salt === 0x74726975 ? 0.25 : 0.5;

describe("strewTriangles", () => {
  test("draws a triangle by its share of the area", () => {
    const place = strewTriangles(POINTS, TRIANGLES)!;
    for (let i: number = 0; i < 90; ++i) {
      // Ninety tickets give ten to each ninth of the whole area.
      const start: number = i < 10 ? 0 : i < 70 ? 10 : 20;
      const width: number = i < 10 ? 1 : i < 70 ? 3 : 2;
      const { x } = place(at((i + 0.5) / 90));
      // The root of a quarter goes half of the way from the first corner, between the other two.
      assert.ok(Math.abs(x - (start + width / 4)) <= 1e-14, `ticket ${i} gives ${x}`);
    }
  });

  test("draws the same places at any size, where the areas have no number of their own", () => {
    const place = strewTriangles(POINTS, TRIANGLES)!;
    for (const power of [-600, -530, 505, 1000]) {
      const size: number = 2 ** power;
      const scaled = strewTriangles(POINTS.map(({ x, z }) => ({ x: x * size, y: 0, z: z * size })), TRIANGLES)!;
      for (let i: number = 0; i < 90; ++i) {
        const { x, z } = place(at((i + 0.5) / 90));
        assert.deepEqual(scaled(at((i + 0.5) / 90)), { x: x * size, y: 0, z: z * size }, `ticket ${i} at 2^${power}`);
      }
    }
  });

  test("has no place on triangles without an area", () => {
    assert.equal(strewTriangles(POINTS, [3, 4, 5]), null);
  });
});
