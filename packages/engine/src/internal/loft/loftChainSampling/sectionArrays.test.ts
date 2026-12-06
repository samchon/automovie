import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sectionArrays } from "./sectionArrays";

describe("sectionArrays", () => {
  test("reads the layer's own coefficient and slope rows", () => {
    const layer: IAutoMovieLoftChain.ILayer = { y: 0, coefficients: [1, 2], slopes: [3, 4] };
    const [coefficients, slopes] = sectionArrays(layer);
    assert.equal(coefficients, layer.coefficients);
    assert.equal(slopes, layer.slopes);
  });
});
