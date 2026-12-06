import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { supportTrajectorySide } from "./supportTrajectorySide";

describe("supportTrajectorySide", () => {
  test("reads a contact's side from its part", () => {
    assert.equal(supportTrajectorySide({ part: "leftFoot", kind: "bear" }), "left");
    assert.equal(supportTrajectorySide({ part: "rightFoot", kind: "bear" }), "right");
    assert.equal(supportTrajectorySide({ part: "leftHand", kind: "grip" }), "left");
  });
});
