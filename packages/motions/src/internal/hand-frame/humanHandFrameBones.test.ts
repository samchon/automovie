import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanHandFrameBones } from "./humanHandFrameBones";

const body = {
  surfaces: {
    regions: {
      indexTipRight: { bone: "rightIndexDistal", point: { x: 0, y: 0, z: 0 } },
      palmRight: { bone: "rightHand", point: { x: 0, y: 0, z: 0 } },
    },
  },
} as unknown as IAutoMovieMotionHumanBody;

test("adds a digit region's own bone after the hand", () => {
  assert.deepEqual(humanHandFrameBones(body, "right", "indexTip" as never, true), [
    "rightHand",
    "rightIndexDistal",
  ]);
  // A region the hand bone itself carries is listed once.
  assert.deepEqual(humanHandFrameBones(body, "right", "palm" as never, true), ["rightHand"]);
});

test("reads only the hand for a surface on the hand bone", () => {
  // A non-digital surface never reads the regions, so a missing one is fine.
  assert.deepEqual(humanHandFrameBones(body, "left", "palm" as never, false), ["leftHand"]);
});
