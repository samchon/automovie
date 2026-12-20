import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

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
});
