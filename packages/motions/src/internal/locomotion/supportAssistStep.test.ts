import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { GET_UP_SECONDS } from "../floor-support/recovery/GET_UP_SECONDS";
import { supportAssistStep } from "./supportAssistStep";

describe("supportAssistStep", () => {
  test("divides the 2.6 s floor rise into four equal keys, one per contact and the stand", () => {
    assert.ok(Math.abs(supportAssistStep() - 0.65) <= 1e-12);
    assert.ok(Math.abs(4 * supportAssistStep() - GET_UP_SECONDS) <= 1e-12);
  });
});
