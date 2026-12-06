import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { station } from "./station";

const chain: IAutoMovieLoftChain = {
  name: "column",
  order: 4,
  rule: "polar",
  samples: 4,
  layers: [
    { y: -1, coefficients: [], slopes: [] },
    { y: 4, coefficients: [], slopes: [] },
    { y: 10, coefficients: [], slopes: [] },
  ],
  pole: { end: "top", point: [0, 11, 0] },
};

describe("station", () => {
  test("reads the end layers' stations, not the pole's", () => {
    assert.equal(station(chain, "bottom"), -1);
    assert.equal(station(chain, "top"), 10);
  });
});
