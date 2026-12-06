import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { solidMeshPlanRefused } from "./solidMeshPlanRefused";

describe("solidMeshPlanRefused", () => {
  test("names a construction refusal with the given reason", () => {
    assert.deepEqual(solidMeshPlanRefused("a diagonal crosses"), {
      success: false,
      type: "construction",
      reason: "a diagonal crosses",
    });
  });

  test("returns a fresh record per call", () => {
    assert.notEqual(solidMeshPlanRefused("same"), solidMeshPlanRefused("same"));
  });
});
