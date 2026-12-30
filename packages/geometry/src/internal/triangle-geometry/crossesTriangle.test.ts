import assert from "node:assert/strict";
import { it } from "vitest";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { crossesTriangle } from "./crossesTriangle";
import { hasTriangleArea } from "./hasTriangleArea";

it("distinguishes collinear and adjacent corners across the binary64 range", () => {
  for (const exponent of [-1000, -540, 0, 540, 1000]) {
    const s = powerOfTwo(exponent);
    for (const zero of [0, -0]) {
      // In each coordinate plane the determinant is s times (t - 2s).
      for (const t of [adjacentFloat64(2 * s, false), 2 * s, adjacentFloat64(2 * s, true)]) {
        const face = [zero, zero, zero, s, s, zero, 2 * s, t, zero];
        assert.equal(hasTriangleArea(face, 0), t !== 2 * s);
        assert.equal(hasTriangleArea(face, 0, 6, 3), t !== 2 * s);
        assert.equal(hasTriangleArea(face, 0, 0, 3), false);
        assert.equal(hasTriangleArea([zero, zero, zero, zero, s, s, zero, 2 * s, t], 0), t !== 2 * s);
        assert.equal(hasTriangleArea([zero, zero, zero, s, zero, s, 2 * s, zero, t], 0), t !== 2 * s);
      }
    }
  }
});

it("counts a ray on the shared diagonal once and excludes a coplanar origin", () => {
  for (const exponent of [-1000, -600, -220, 0, 300, 1000]) {
    const s = powerOfTwo(exponent);
    const sheet = [s, -s, -s, s, s, -s, s, s, s, s, -s, -s, s, -s, s, s, s, s];
    for (const x of [adjacentFloat64(s, false), s, adjacentFloat64(s, true)])
      for (const y of [0, -0, -s / 2, s / 2])
        for (const z of [adjacentFloat64(y, false), y, adjacentFloat64(y, true)]) {
          const hits = Number(crossesTriangle(sheet, 0, x, y, z)) + Number(crossesTriangle(sheet, 9, x, y, z));
          assert.equal(hits, Number(x < s));
        }
  }
});
