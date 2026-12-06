import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanHandFrameRegion } from "./humanHandFrameRegion";

const pad = { bone: "leftIndexDistal", point: { x: 0, y: 0.01, z: 0 } };
const body = {
  surfaces: { regions: { indexTipLeft: pad } },
} as unknown as IAutoMovieMotionHumanBody;

test("reads the side's declared region for a hand surface", () => {
  assert.equal(humanHandFrameRegion(body, "left", "indexTip" as never), pad);
});

test("refuses a surface the body declares no region for, naming the region", () => {
  assert.throws(
    () => humanHandFrameRegion(body, "right", "indexTip" as never),
    /missing region indexTipRight/,
  );
});
