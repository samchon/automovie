import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readLoftChainLift } from "./readLoftChainLift";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

function chain(lift: boolean): IAutoMovieLoftChain {
  return {
    name: "lift",
    basis: "spline",
    order: 2,
    rule: "polar",
    samples: 4,
    layers: [
      {
        y: 0,
        coefficients: [1, 1, 1, 1],
        slopes: [0, 0, 0, 0],
        ...(lift ? { lift: [4, -2], liftSlopes: [0, 0] } : {}),
      },
      { y: 10, coefficients: [1, 1, 1, 1], slopes: [0, 0, 0, 0] },
    ],
  };
}

describe("readLoftChainLift", () => {
  test("reads no lift when no layer carries one", () => {
    assert.equal(readLoftChainLift(chain(false), 5), null);
  });

  test("blends a lifted layer toward zero lift on an unlifted one", () => {
    assert.deepEqual(readLoftChainLift(chain(true), 0), [4, -2]);
    assert.deepEqual(readLoftChainLift(chain(true), 10), [0, 0]);
    // Flat ends: the cubic Hermite midpoint is the mean.
    assert.deepEqual(readLoftChainLift(chain(true), 5), [2, -1]);
  });
});
