import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { standAbduction } from "./standAbduction";

test("reads the abduction the relaxed left arm hangs at", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  assert.equal(standAbduction(body), body.relaxed.leftUpperArm![1]);
  assert.ok(Number.isFinite(standAbduction(body)));
});
