import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bendLowerStoopReach } from "./bendLowerStoopReach";

test("is the law of cosines over the thigh and the shank at the stoop's 30 degree knee", () => {
  const body = { measure: { thigh: 0.4, shank: 0.3 } } as IAutoMovieMotionHumanBody;
  // The hip-to-ankle chord across a 30 degree knee: the interior angle is 150.
  const expected: number = 0.16 + 0.09 + 2 * 0.4 * 0.3 * Math.cos(Math.PI / 6);
  assert.ok(Math.abs(bendLowerStoopReach(body) - expected) < 1e-15);
  // Shorter than the straight leg, longer than the folded one.
  assert.ok(bendLowerStoopReach(body) < 0.7 * 0.7 && bendLowerStoopReach(body) > 0.1 * 0.1);
});
