import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { refuseHumanOccupiedHand } from "./refuseHumanOccupiedHand";

describe("refuseHumanOccupiedHand", () => {
  function refusal(run: () => never): AutoMovieMotionHumanRefusal {
    try {
      run();
    } catch (error) {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      return error;
    }
    assert.fail("no refusal was thrown");
  }

  test("offers the other hand when it is free", () => {
    const error = refusal(() =>
      refuseHumanOccupiedHand("wave", "left", "cup", false),
    );
    assert.equal(error.kind, "affordance");
    assert.equal(error.axis, "hand");
    assert.equal(error.value, "left");
    assert.deepEqual(error.feasible, { kind: "alternatives", values: ["right"] });
    assert.equal(error.reason, "wave needs the left hand, which holds cup");
    assert.equal(
      error.fix,
      "put cup down or hand it over first, or perform wave with the free hand",
    );
  });

  test("offers no hand when both are occupied, and names when the hold began", () => {
    const error = refusal(() =>
      refuseHumanOccupiedHand("write", "right", "pen", true, "pick-up"),
    );
    assert.deepEqual(error.feasible, { kind: "alternatives", values: [] });
    assert.equal(
      error.reason,
      "write needs the right hand, which holds pen since pick-up",
    );
  });
});
