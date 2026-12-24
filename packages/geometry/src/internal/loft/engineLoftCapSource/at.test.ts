import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "./at";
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
    { y: 10, coefficients: [], slopes: [] },
  ],
  pole: { end: "top", point: [0, 12, 0], source: source(12, 10) },
  opposite: { end: "bottom", point: [0, -2, 0], source: source(-2, 0) },
};

describe("at", () => {
  test("reads no cap inside the layer range, ends included", () => {
    assert.equal(at(chain, 0), null);
    assert.equal(at(chain, 5), null);
    assert.equal(at(chain, 10), null);
  });

  test("finds the cap whose interval holds the station, either end", () => {
    assert.equal(at(chain, 11), chain.pole!.source);
    assert.equal(at(chain, 12), chain.pole!.source);
    assert.equal(at(chain, -1), chain.opposite!.source);
    assert.equal(at(chain, -2), chain.opposite!.source);
  });

  test("reads no cap past every retained source or on a pole without one", () => {
    assert.equal(at(chain, 13), null);
    assert.equal(at(chain, -3), null);
    assert.equal(at({ ...chain, pole: { end: "top", point: [0, 12, 0] } }, 11), null);
  });
});
