import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { prepareBears } from "./prepareBears";

function contactWindow(
  part: IAutoMovieMotionHumanContactWindow["part"],
  support: IAutoMovieMotionHumanContactWindow.ISupport,
): IAutoMovieMotionHumanContactWindow {
  return { part, kind: "bear", start: 0, end: 1, support };
}

test("bears only the named hand's window on the named prop", () => {
  const bears = prepareBears("left", "box");
  assert.equal(bears(contactWindow("leftHand", { kind: "prop", subject: "box" })), true);
  assert.equal(bears(contactWindow("rightHand", { kind: "prop", subject: "box" })), false);
  assert.equal(bears(contactWindow("leftHand", { kind: "prop", subject: "rail" })), false);
  assert.equal(bears(contactWindow("leftHand", { kind: "ground" })), false);
});
