import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { endpoint } from "./endpoint";

describe("endpoint", () => {
  test("pairs the layer's coefficients with its parameter-space derivatives", () => {
    const layer: IAutoMovieLoftChain.ILayer = {
      y: 0,
      coefficients: [1, 2],
      slopes: [9, 9],
      coefficientSource: {
        parameter: { type: "root", pole: -1, end: "bottom" },
        slopes: [3, 4],
        curvatures: [5, 6],
        ends: {},
      },
    };
    const end = endpoint(layer);
    assert.deepEqual(end, { value: [1, 2], slope: [3, 4], curvature: [5, 6] });
    assert.equal(end.value, layer.coefficients);
  });
});
