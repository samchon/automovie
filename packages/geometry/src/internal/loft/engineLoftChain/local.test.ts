import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { local } from "./local";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

const slopes: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
const chain: IAutoMovieLoftChain = {
  name: "column",
  basis: "spline",
  order: 4,
  rule: "polar",
  samples: 4,
  layers: [
    { y: 0, coefficients: [3, 1, -1, 1, 3, 5, 3, 1], slopes },
    { y: 10, coefficients: [4, 2, 0, 2, 3, 5, 3, 1], slopes },
  ],
};

describe("local", () => {
  test("expresses world points in the horizontal station frame", () => {
    assert.deepEqual(
      local(chain, 2.5, [
        [4, 2.5, 3],
        [-1, 7, 0.5],
      ]),
      [
        [4, 3],
        [-1, 0.5],
      ],
    );
  });

  test("returns no point for none", () => {
    assert.deepEqual(local(chain, 2.5, []), []);
  });
});
