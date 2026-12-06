import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bendLowerHipDrop } from "./bendLowerHipDrop";
import { bendLowerHipShare } from "./bendLowerHipShare";

const body = { measure: { ankleHeight: 0.07, shank: 0.43, thigh: 0.43, hipHeight: 0.93 } } as IAutoMovieMotionHumanBody;

test("drops the hips by the standing hip height the strategy does not keep", () => {
  assert.equal(bendLowerHipDrop(body, 0, 0), 0);
  for (const [knee, heel] of [[40, 0], [90, 0], [135, 10]] as const)
    assert.ok(Math.abs(bendLowerHipDrop(body, knee, heel) + bendLowerHipShare(body, knee, heel) * 0.93 - 0.93) < 1e-15);
});
