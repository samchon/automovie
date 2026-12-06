import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { remember } from "./remember";

describe("remember", () => {
  test("snapshots a layer's rows as copies", () => {
    const layer: IAutoMovieLoftChain.ILayer = {
      y: 4,
      coefficients: [1, 2],
      slopes: [3, 4],
      curvatures: [5, 6],
    };
    const out = remember(layer, null);
    assert.deepEqual(out, {
      station: 4,
      value: [1, 2],
      slope: [3, 4],
      curvature: [5, 6],
      unavailable: null,
    });
    layer.coefficients[0] = 9;
    assert.equal(out.value[0], 1);
  });

  test("records missing curvatures as null and keeps the refusal", () => {
    assert.deepEqual(remember({ y: 0, coefficients: [1, 2], slopes: [0, 0] }, "no source"), {
      station: 0,
      value: [1, 2],
      slope: [0, 0],
      curvature: null,
      unavailable: "no source",
    });
  });
});
