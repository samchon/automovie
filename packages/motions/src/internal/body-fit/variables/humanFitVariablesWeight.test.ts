import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { WEIGHT } from "./human-fit-variables-weight/WEIGHT";
import { humanFitVariablesWeight } from "./humanFitVariablesWeight";

describe("humanFitVariablesWeight", () => {
  test("weighs the pelvis's place, then its heading, then a joint angle", () => {
    assert.equal(humanFitVariablesWeight({ kind: "place", axis: "y" }), WEIGHT[0]);
    assert.equal(humanFitVariablesWeight({ kind: "heading", axis: "pitch" }), WEIGHT[1]);
    assert.equal(
      humanFitVariablesWeight({ kind: "angle", bone: "spine", axis: 0 }),
      WEIGHT[2],
    );
  });
});
