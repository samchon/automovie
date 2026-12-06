import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { phase } from "./phase";

const chain: IAutoMovieLoftChain = {
  name: "column",
  order: 4,
  rule: "polar",
  samples: 4,
  layers: [
    { y: 0, coefficients: [], slopes: [] },
    { y: 10, coefficients: [], slopes: [] },
  ],
  pole: { end: "top", point: [0, 12, 0] },
};

describe("phase", () => {
  test("prepares no cap reader inside the layers or without a retained source", () => {
    assert.equal(phase(chain, 0), null);
    assert.equal(phase(chain, 10), null);
    assert.equal(phase(chain, 11), null);
  });
});
