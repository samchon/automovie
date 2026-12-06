import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { engineDiagnostic } from "./engineDiagnostic";

describe("engineDiagnostic", (): void => {
  test("targets the shot and joins the field to its expectation", (): void => {
    assert.deepEqual(engineDiagnostic("s1", "effectCues", "must be bounded"), {
      code: "engine-validation-failed",
      category: "error",
      phase: "compile",
      target: "shot:s1",
      path: null,
      message:
        "effectCues must be bounded. Correct the owning shot source before running the builder.",
    });
  });
});
