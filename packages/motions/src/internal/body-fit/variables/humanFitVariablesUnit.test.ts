import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { UNIT } from "./human-fit-variables-unit/UNIT";
import { humanFitVariablesUnit } from "./humanFitVariablesUnit";

describe("humanFitVariablesUnit", () => {
  test("measures a place in its own unit and every rotation in the other", () => {
    assert.equal(humanFitVariablesUnit({ kind: "place", axis: "x" }), UNIT[0]);
    assert.equal(humanFitVariablesUnit({ kind: "heading", axis: "roll" }), UNIT[1]);
    assert.equal(humanFitVariablesUnit({ kind: "angle", bone: "neck", axis: 1 }), UNIT[1]);
  });
});
