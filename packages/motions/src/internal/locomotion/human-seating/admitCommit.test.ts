import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { admitCommit } from "./admitCommit";

describe("admitCommit", () => {
  test("admits a commit at the seat contact, to a nanosecond", () => {
    admitCommit(1.25, 1.25);
    admitCommit(1.25, 1.25 + 5e-10);
    admitCommit(1.25, 1.25 - 5e-10);
  });

  test("refuses a commit away from the seat contact on the commit axis", () => {
    for (const commit of [1.25 + 2e-9, 1]) {
      let refusal: unknown;
      try {
        admitCommit(1.25, commit);
      } catch (error: unknown) {
        refusal = error;
      }
      assert.ok(refusal instanceof AutoMovieMotionHumanRefusal);
      assert.equal(refusal.axis, "commit");
      assert.equal(refusal.value, commit);
    }
  });
});
