import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitGlanceAnchors } from "./admitGlanceAnchors";

const turn = (anchor?: string) => ({ speaker: "a", start: 0, end: 1, ...(anchor === undefined ? {} : { anchor }) });

test("admits turns with distinct anchors or none", () => {
  admitGlanceAnchors([turn("x"), turn(), turn("y"), turn()]);
});

test("refuses an empty or repeated anchor on the turns' anchor axis", () => {
  for (const [turns, value] of [
    [[turn("")], ""],
    [[turn("x"), turn("y"), turn("x")], "x"],
  ] as const) {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => admitGlanceAnchors(turns));
    assert.equal(refusal?.axis, "turns.anchor");
    assert.equal(refusal?.value, value);
  }
});
