import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidCycleCentre } from "./solidCycleCentre";

describe("solidCycleCentre", () => {
  test("averages the chart vertices", () => {
    assert.deepEqual(solidCycleCentre({ chart: [[0, 0], [2, 0], [2, 2], [0, 2]] }), [1, 1]);
    assert.deepEqual(solidCycleCentre({ chart: [[3, -1]] }), [3, -1]);
  });
});
