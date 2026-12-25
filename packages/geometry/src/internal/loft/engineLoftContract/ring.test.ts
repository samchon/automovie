import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { ring } from "./ring";

describe("ring", () => {
  test("borrows a ring whose XZ projection encloses area, whatever its heights", () => {
    const points: readonly AutoMovieVector3Tuple[] = [
      [0, 2, 0],
      [1, -1, 0],
      [0, 3, 1],
    ];
    assert.strictEqual(ring("loft", 4, points), points);
  });

  test("refuses a ring whose XZ projection is a line, naming its layer", () => {
    assert.throws(
      () =>
        ring("loft", 4, [
          [0, 2, 0],
          [1, -1, 0],
          [2, 3, 0],
        ]),
      /loft: layer 4's ring of 3 points encloses no area/,
    );
  });

  test("certifies translated triangles at 2^27 where naive shoelace cancels to zero, and rejects translated collinear points", () => {
    const q: number = powerOfTwo(27);
    const tri: readonly AutoMovieVector3Tuple[] = [
      [q, 0, q],
      [q + 1, 0, q],
      [q, 0, q + 1],
    ];
    assert.strictEqual(ring("loft", 7, tri), tri);
    assert.throws(
      () =>
        ring("loft", 7, [
          [q, 0, q],
          [q + 1, 0, q + 1],
          [q + 2, 0, q + 2],
        ]),
      /loft: layer 7's ring of 3 points encloses no area/,
    );
  });
});
