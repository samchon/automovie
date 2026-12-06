import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareBears } from "./prepareBears";

const window = (part: string, kind: string, subject?: string) =>
  ({ part, support: { kind, subject } }) as unknown as IAutoMovieMotionHumanContactWindow;

test("bears only the named hand's window on the named prop", () => {
  const bears = prepareBears("left", "box");
  assert.equal(bears(window("leftHand", "prop", "box")), true);
  assert.equal(bears(window("rightHand", "prop", "box")), false);
  assert.equal(bears(window("leftHand", "prop", "rail")), false);
  assert.equal(bears(window("leftHand", "ground")), false);
});
