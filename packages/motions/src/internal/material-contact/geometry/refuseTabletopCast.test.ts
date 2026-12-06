import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { refuseTabletopCast } from "./refuseTabletopCast";

test("refuses an incomplete cast as a participant refusal naming the subjects it has", () => {
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => refuseTabletopCast([{ name: "first", subject: "ann" }]));
  assert.equal(refusal?.kind, "participant");
  assert.equal(refusal?.axis, "roles");
  assert.deepEqual(refusal?.value, ["ann"]);
});
