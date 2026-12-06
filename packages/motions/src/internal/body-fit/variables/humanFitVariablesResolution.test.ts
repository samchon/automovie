import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { RESOLUTION } from "./human-fit-variables-resolution/RESOLUTION";
import { humanFitVariablesResolution } from "./humanFitVariablesResolution";

describe("humanFitVariablesResolution", () => {
  test("resolves a place by its resolution and every rotation by the other", () => {
    assert.equal(humanFitVariablesResolution({ kind: "place", axis: "x" }), RESOLUTION[0]);
    assert.equal(
      humanFitVariablesResolution({ kind: "heading", axis: "roll" }),
      RESOLUTION[1],
    );
    assert.equal(
      humanFitVariablesResolution({ kind: "angle", bone: "spine", axis: 2 }),
      RESOLUTION[1],
    );
  });
});
