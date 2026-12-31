import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AREA_QUADS } from "../../test/engine/AREA_QUADS";
import { measureContourFace64 } from "./measureContourFace64";

describe("measureContourFace64", () => {
  test("reads the cross-product length in square millimetres and square metres", () => {
    // Legs 3 mm and 4 mm: |(q - p) x (r - p)| = 12 mm^2 = 1.2e-5 m^2.
    const face = measureContourFace64([1, 1, 1], [4, 1, 1], [1, 5, 1]);
    assert.equal(face.millimetresSquared, 12);
    assert.ok(Math.abs(face.metresSquared - 1.2e-5) < 1e-18);
  });

  test("measures zero for collinear points", () => {
    assert.deepEqual(measureContourFace64([0, 0, 0], [1, 1, 1], [2, 2, 2]), {
      millimetresSquared: 0,
      metresSquared: 0,
    });
  });

  test("is zero exactly for collinear corners, whatever the rounded products say", () => {
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]] as const) {
      const [flat, minute] = [AREA_QUADS.collinear, AREA_QUADS.minute].map((quad) => measureContourFace64(quad[i], quad[j], quad[k]));
      assert.deepEqual(flat, { millimetresSquared: 0, metresSquared: 0 });
      // Both areas are real and lie below the least positive number.
      assert.deepEqual(minute, { millimetresSquared: Number.MIN_VALUE, metresSquared: Number.MIN_VALUE });
    }
  });
});
