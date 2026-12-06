import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { refuseWear } from "./refuseWear";

describe("refuseWear", () => {
  test("refuses the wear axis with the shell and reason", () => {
    const refusal: AutoMovieMotionHumanRefusal = refuseWear("helmet", "the shell has no wear socket");
    assert.equal(refusal.kind, "affordance");
    assert.equal(refusal.axis, "wear");
    assert.equal(refusal.value, "helmet");
    assert.equal(refusal.reason, "the shell has no wear socket");
    assert.equal(
      refusal.fix,
      "use a held rigid shell with a compatible wear socket and both side walls",
    );
  });
});
