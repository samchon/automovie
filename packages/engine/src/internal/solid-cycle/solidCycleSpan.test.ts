import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidCycleSpan } from "./solidCycleSpan";

describe("solidCycleSpan", () => {
  test("reads the lowest and highest phase", () => {
    assert.deepEqual(solidCycleSpan({ chart: [[0, 3], [1, -1], [2, 5]] }), [-1, 5]);
  });

  test("gives an empty chart the inverted infinite span", () => {
    assert.deepEqual(solidCycleSpan({ chart: [] }), [Infinity, -Infinity]);
  });
});
