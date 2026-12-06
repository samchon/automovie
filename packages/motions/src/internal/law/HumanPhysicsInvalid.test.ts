import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPhysicsInvalid } from "./HumanPhysicsInvalid";

describe("HumanPhysicsInvalid", () => {
  test("refuses a balance field's value with the given fix", () => {
    const refusal = HumanPhysicsInvalid("weight", 2, "give a weight in [0, 1]");
    assert.ok(refusal instanceof AutoMovieMotionHumanRefusal);
    assert.equal(refusal.kind, "parameter");
    assert.equal(refusal.axis, "balance.weight");
    assert.equal(refusal.value, 2);
    assert.equal(refusal.feasible, null);
    assert.equal(refusal.reason, "the balance cannot use this weight");
    assert.equal(refusal.fix, "give a weight in [0, 1]");
  });
});
