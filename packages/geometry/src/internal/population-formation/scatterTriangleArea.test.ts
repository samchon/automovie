import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { scatterTriangleArea } from "./scatterTriangleArea";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function at(x: number, y: number, z: number = 0): IAutoMovieVector3 {
  return { x, y, z };
}

/** The base-two logarithm of twice the area, which may be past any number. */
function power(area: ReturnType<typeof scatterTriangleArea>): number {
  return typeof area === "number" ? Math.log2(area) : Math.log2(area.magnitude) + area.exponent;
}

describe("scatterTriangleArea", () => {
  test("is twice the area of a triangle in space", () => {
    assert.equal(scatterTriangleArea(at(1, 1), at(4, 1), at(1, 5)), 12);
    // Sides (1, 0, 1) and (0, 1, 1) have the cross product (-1, -1, 1).
    const slanted = scatterTriangleArea(ORIGIN, at(1, 0, 1), at(0, 1, 1));
    assert.ok(typeof slanted === "number" && Math.abs(slanted - Math.sqrt(3)) <= 1e-15);
  });

  test("keeps a sliver that rounding would lay flat", () => {
    const e: number = Number.EPSILON;
    const [b, c] = [at(1, 1 + e), at(1 - e, 1)];
    // The exact cross product is 1 - (1 + e) (1 - e), the square of e.
    assert.equal(b.x * c.y - b.y * c.x, 0);
    assert.equal(power(scatterTriangleArea(ORIGIN, b, c)), -104);
  });

  test("has no area for points of one line, wherever it lies", () => {
    for (const [a, b, c] of [
      [ORIGIN, at(0.1, 0.2, 0.3), at(0.2, 0.4, 0.6)],
      [at(2 ** -60, 2 ** -60), at(1, 1), at(3, 3)],
      [at(1e300, 0), at(-1e300, 0), at(1, 0)],
      [at(5, 5), at(5, 5), at(7, 1)],
    ] as const)
      assert.equal(scatterTriangleArea(a, b, c), 0);
  });

  test("keeps an area that no number can hold", () => {
    for (const side of [1000, -1000, -1074])
      assert.equal(power(scatterTriangleArea(ORIGIN, at(2 ** side, 0), at(0, 2 ** side))), 2 * side);
  });
});
