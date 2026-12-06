import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { isFramedLoftLayer } from "./isFramedLoftLayer";

describe("isFramedLoftLayer", () => {
  const frame: IAutoMovieLoftSectionFrame = {
    origin: [0, 0, 0],
    u: [1, 0, 0],
    v: [0, 0, 1],
  };
  const layer: IAutoMovieLoftChain.ILayer = {
    y: 0,
    coefficients: [],
    slopes: [],
  };

  test("needs both a frame and its first derivatives", () => {
    assert.equal(isFramedLoftLayer({ ...layer, frame, frameSlopes: frame }), true);
    assert.equal(isFramedLoftLayer({ ...layer, frame }), false);
    assert.equal(isFramedLoftLayer({ ...layer, frameSlopes: frame }), false);
    assert.equal(isFramedLoftLayer(layer), false);
  });
});
