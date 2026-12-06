import type { IAutoMovieLoftViewRead } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { copy } from "./copy";

describe("copy", () => {
  test("copies every jet value by value", () => {
    const inputs: IAutoMovieLoftViewRead.IJets = {
      extents: [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12]],
      shoulders: [[0.1, 0.2, 0.3], [0.4, 0.5, 0.6], [0.7, 0.8, 0.9], [0.15, 0.25, 0.35]],
    };
    const out: IAutoMovieLoftViewRead.IJets = copy(inputs);
    assert.deepEqual(out, inputs);
    assert.notEqual(out.extents, inputs.extents);
    assert.notEqual(out.shoulders, inputs.shoulders);
    out.extents.forEach((jet, q) => assert.notEqual(jet, inputs.extents[q]));
    out.shoulders.forEach((jet, q) => assert.notEqual(jet, inputs.shoulders[q]));
  });
});
