import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { model } from "./model";

test("reads the body's own mass model", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  assert.equal(model(body), body.massModel);
});
