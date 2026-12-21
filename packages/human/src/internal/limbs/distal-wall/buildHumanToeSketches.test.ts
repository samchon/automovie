import assert from "node:assert/strict";
import { test } from "vitest";

import { buildHumanToeSketches } from "./buildHumanToeSketches";

test("the toe hinge carries signed contacts and the pole as the proximal bone grows", (): void => {
  for (const x of [20, 23]) {
    const wall = buildHumanToeSketches(
      { centres: [[0, 0, 0], [x, 0, 0], [x + 20, 0, 0]], halves: [3] },
      [
        [-2, [4.1, 0.2], [-0.5, 4], [-5, 0.4], [1, -4], [0.4, 0.4, 0.4, 0.4]],
        [8, [4.1, 0.2], [-0.5, 4], [-4.75, 0.4], [1, -4], [0.4, 0.4, 0.4, 0.4]],
      ],
      12,
    );
    assert.deepEqual(wall.knots, [x - 2, x + 8]);
    assert.equal(wall.tips![1]!.tip, x + 12);
    assert.deepEqual(wall.values.slice(0, 8).map((field) => field[1]), [
      4.1, 0.2, -0.5, 4, -4.75, 0.4, 1, -4,
    ]);
  }
});
