import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanForceResponse } from "@automovie/interface";

import { fulcrum } from "./fulcrum";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

function read(body: IAutoMovieMotionHumanBody, params: IAutoMovieMotionHumanForceResponse.IParams) {
  return fulcrum(motionActionContext(body, params));
}

test("turns the body over the named thrower's region, onto an optional landing region", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  assert.deepEqual(read(body, { partner: "b", fulcrum: "lowerBack" }), { by: "b", fulcrum: "lowerBack" });
  assert.deepEqual(read(body, { partner: "b", fulcrum: "hipRight", on: "upperBack" }), {
    by: "b",
    fulcrum: "hipRight",
    on: "upperBack",
  });
});

test("refuses a throw without both a thrower and a fulcrum", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const refused = (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.kind === "participant" && error.axis === "fulcrum";
  assert.throws(() => read(body, { fulcrum: "hipRight" }), refused);
  assert.throws(() => read(body, { partner: "b" }), refused);
});
