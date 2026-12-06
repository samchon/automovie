import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieLoftChain } from "@automovie/interface";

import { prepareLoftFrameEnd } from "./prepareLoftFrameEnd";

describe("prepareLoftFrameEnd", () => {
  const layer: IAutoMovieLoftChain.ILayer = {
    y: 0,
    coefficients: [],
    slopes: [],
    frame: { origin: [1, 2, 3], u: [4, 5, 6], v: [7, 8, 9] },
    frameSlopes: { origin: [0, 1, 0], u: [0, 0, 0], v: [0, 0, 0] },
  };

  test("flattens the frame and its slopes without a curvature", () => {
    const end = prepareLoftFrameEnd(layer);
    assert.deepEqual(end, {
      value: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      slope: [0, 1, 0, 0, 0, 0, 0, 0, 0],
    });
    assert.equal("curvature" in end, false);
  });

  test("flattens the frame curvatures when present", () => {
    assert.deepEqual(
      prepareLoftFrameEnd({
        ...layer,
        frameCurvatures: { origin: [0, 0, 2], u: [0, 0, 0], v: [0, 0, 0] },
      }).curvature,
      [0, 0, 2, 0, 0, 0, 0, 0, 0],
    );
  });
});
