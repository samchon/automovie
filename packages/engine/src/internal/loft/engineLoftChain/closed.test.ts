import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { closed } from "./closed";

const chain: IAutoMovieLoftChain = {
  name: "column",
  order: 4,
  rule: "polar",
  samples: 4,
  layers: [
    { y: 0, coefficients: [], slopes: [] },
    { y: 10, coefficients: [], slopes: [] },
  ],
};

describe("closed", () => {
  test("closes only the end a pole or its opposite names", () => {
    const capped: IAutoMovieLoftChain = { ...chain, pole: { end: "top", point: [0, 11, 0] } };
    assert.equal(closed(capped, "top"), true);
    assert.equal(closed(capped, "bottom"), false);
    const opposite: IAutoMovieLoftChain = { ...capped, opposite: { end: "bottom", point: [0, -1, 0] } };
    assert.equal(closed(opposite, "bottom"), true);
  });

  test("leaves both ends of an uncapped chain open", () => {
    assert.equal(closed(chain, "top"), false);
    assert.equal(closed(chain, "bottom"), false);
  });
});
