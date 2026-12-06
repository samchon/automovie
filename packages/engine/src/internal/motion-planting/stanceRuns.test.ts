import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { stanceRuns } from "./stanceRuns";

describe("stanceRuns", () => {
  test("groups consecutive grounded samples into inclusive runs", () => {
    assert.deepEqual(stanceRuns([0, 0, null, null, 0.1, null, 0]), [
      { start: 0, end: 1 }, { start: 4, end: 4 }, { start: 6, end: 6 },
    ]);
  });
  test("reads no run for a foot always in swing", () => {
    assert.deepEqual(stanceRuns([null, null]), []);
  });
});
