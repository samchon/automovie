import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { targetsConstructionSplitBandTrace } from "./targetsConstructionSplitBandTrace";

describe("targetsConstructionSplitBandTrace", () => {
  test("marks the backward indices and keeps the other values finite", () => {
    assert.deepEqual(targetsConstructionSplitBandTrace([1.5, 2, 3], [1]), [
      { kind: "finite", value: 1.5 },
      { kind: "backward" },
      { kind: "finite", value: 3 },
    ]);
  });

  test("reads every value as finite without backward indices", () => {
    assert.deepEqual(targetsConstructionSplitBandTrace([4], []), [{ kind: "finite", value: 4 }]);
  });
});
