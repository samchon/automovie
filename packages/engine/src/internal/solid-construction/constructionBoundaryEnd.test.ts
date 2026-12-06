import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionBoundaryEnd } from "./constructionBoundaryEnd";

describe("constructionBoundaryEnd", () => {
  test("reads the first layer at the bottom and the last at the top", () => {
    const chain = { layers: [{ y: 0 }, { y: 1 }, { y: 2 }] } as unknown as IAutoMovieLoftChain;
    assert.equal(constructionBoundaryEnd(chain, "bottom"), chain.layers[0]);
    assert.equal(constructionBoundaryEnd(chain, "top"), chain.layers[2]);
  });
});
