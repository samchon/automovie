import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { STEP } from "./human-fit-variables-reach/STEP";
import { humanFitVariablesReach } from "./humanFitVariablesReach";

describe("humanFitVariablesReach", () => {
  test("reaches a place by its step and every rotation by the other", () => {
    assert.equal(humanFitVariablesReach({ kind: "place", axis: "z" }), STEP[0]);
    assert.equal(humanFitVariablesReach({ kind: "heading", axis: "pitch" }), STEP[1]);
    assert.equal(humanFitVariablesReach({ kind: "angle", bone: "chest", axis: 0 }), STEP[1]);
  });
});
