import assert from "node:assert/strict";
import { test } from "vitest";
import { captureRefusal } from "../test/motions/captureRefusal";
import { admitGlanceAnchors } from "./admitGlanceAnchors";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

const turn = (anchor?: string) => ({ speaker: "a", start: 0, end: 1, ...(anchor === undefined ? {} : { anchor }) });

test("admits turns with distinct anchors or none", () => {
  admitGlanceAnchors([turn("x"), turn(), turn("y"), turn()]);
});

test("refuses an empty or repeated anchor on the turns' anchor axis", () => {
  for (const [turns, value] of [
    [[turn("")], ""],
    [[turn("x"), turn("y"), turn("x")], "x"],
  ] as const) {
    const refusal = captureRefusal(isHumanMotionAbort, () => admitGlanceAnchors(turns));
    assert.equal(refusal?.axis, "turns.anchor");
    assert.equal(refusal?.value, value);
  }
});
