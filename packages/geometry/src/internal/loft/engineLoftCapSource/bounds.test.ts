import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { bounds } from "./bounds";
import type { IAutoMovieLoftCapSource } from "../../../geometry/loft/IAutoMovieLoftCapSource";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

/** A retained cap source from a station to its adjacent end layer. */
function source(station: number, adjacent: number): IAutoMovieLoftCapSource.ISource {
  return {
    station,
    adjacent,
    axis: { at: () => ({ origin: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] }) },
    point: [0, station, 0],
    boundary: "",
    scalar: "",
  };
}

const chain: IAutoMovieLoftChain = {
  name: "column",
  order: 4,
  rule: "polar",
  samples: 4,
  layers: [
    { y: 0, coefficients: [], slopes: [] },
    { y: 4, coefficients: [], slopes: [] },
    { y: 10, coefficients: [], slopes: [] },
  ],
};

describe("bounds", () => {
  test("spans the end layers of a chain without retained caps", () => {
    assert.deepEqual(bounds(chain), [0, 10]);
    assert.deepEqual(bounds({ ...chain, pole: { end: "top", point: [0, 12, 0] } }), [0, 10]);
  });

  test("extends each end to its retained cap source's station", () => {
    assert.deepEqual(
      bounds({
        ...chain,
        pole: { end: "top", point: [0, 12, 0], source: source(12, 10) },
        opposite: { end: "bottom", point: [0, -2, 0], source: source(-2, 0) },
      }),
      [-2, 12],
    );
    assert.deepEqual(
      bounds({ ...chain, pole: { end: "bottom", point: [0, -3, 0], source: source(-3, 0) } }),
      [-3, 10],
    );
  });
});
