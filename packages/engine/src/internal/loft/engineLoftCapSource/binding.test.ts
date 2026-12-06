import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { binding } from "./binding";

const layer: IAutoMovieLoftChain.ILayer = { y: 10, coefficients: [3, 1], slopes: [0, 0.5] };

describe("binding", () => {
  test("keys the layer's station, coefficient, frame and lift numbers in order", () => {
    assert.equal(binding(layer), "[10,[3,1],[0,0.5],null,null,null,null,null,null,null,null]");
  });

  test("changes with any bound number and ignores unbound fields", () => {
    assert.notEqual(binding({ ...layer, lift: [1, 1] }), binding(layer));
    assert.notEqual(binding({ ...layer, curvatures: [0, 0] }), binding(layer));
    assert.notEqual(
      binding({ ...layer, frame: { origin: [0, 10, 0], u: [1, 0, 0], v: [0, 0, 1] } }),
      binding(layer),
    );
    assert.equal(
      binding({ ...layer, view: { extents: [1, 1, 1, 1], shoulders: [0, 0, 0, 0], curvatures: [0, 0, 0, 0] } }),
      binding(layer),
    );
  });
});
