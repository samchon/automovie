import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPhysicsMissing } from "./HumanPhysicsMissing";

describe("HumanPhysicsMissing", () => {
  test("refuses a balance field the law cannot recommend", () => {
    const refusal = HumanPhysicsMissing("by");
    assert.ok(refusal instanceof AutoMovieMotionHumanRefusal);
    assert.equal(refusal.kind, "parameter");
    assert.equal(refusal.axis, "balance.by");
    assert.equal(refusal.value, undefined);
    assert.equal(refusal.feasible, null);
    assert.equal(
      refusal.reason,
      "the balance needs its by, and the law recommends none",
    );
    assert.equal(refusal.fix, "give balance.by, or leave the balance out");
  });
});
