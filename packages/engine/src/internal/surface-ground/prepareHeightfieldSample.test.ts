import type { IAutoMovieHeightRule } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHeightfieldSample } from "./prepareHeightfieldSample";

const field: IAutoMovieHeightRule.IHeightfield = {
  kind: "heightfield",
  originX: 0,
  originZ: 0,
  spacingX: 1,
  spacingZ: 1,
  columns: 3,
  rows: 2,
  samples: [0, 1, 2, 10, 11, 12],
};

describe("prepareHeightfieldSample", () => {
  test("reads samples row by row", () => {
    const sample = prepareHeightfieldSample(field);
    assert.deepEqual([sample(0, 0), sample(2, 0), sample(1, 1)], [0, 2, 11]);
  });

  test("clamps indices into the declared grid", () => {
    const sample = prepareHeightfieldSample(field);
    assert.deepEqual([sample(-1, 0), sample(3, 0), sample(0, 2), sample(9, 9)], [0, 2, 10, 12]);
  });
});
