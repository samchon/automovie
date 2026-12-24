import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { center } from "./center";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

const spline: IAutoMovieLoftChain = { name: "column", basis: "spline", order: 4, rule: "polar", samples: 4, layers: [] };

describe("center", () => {
  test("averages a spline section's x and z controls", () => {
    assert.deepEqual(center(spline, [3, 1, -1, 1, 3, 5, 3, 1]), [1, 3]);
  });

  test("reads a harmonic section's two constant terms, 2N + 1 coefficients apart", () => {
    const harmonic: IAutoMovieLoftChain = { ...spline, basis: undefined, order: 2 };
    assert.deepEqual(center(harmonic, [7, 1, 2, 3, 4, -5, 6, 7, 8, 9]), [7, -5]);
  });
});
