import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { readHumanEntryHoldingHands } from "./readHumanEntryHoldingHands";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

test("readHumanEntryHoldingHands lists the hands holding the prop, left first", async () => {
  const body: IAutoMovieMotionHumanBody = await BODY;
  assert.deepEqual(readHumanEntryHoldingHands(motionActionContext(body, {}, { holds: { left: "box", right: "box" } }), "box"), ["left", "right"]);
  assert.deepEqual(readHumanEntryHoldingHands(motionActionContext(body, {}, { holds: { right: "box", left: "cup" } }), "box"), ["right"]);
  assert.deepEqual(readHumanEntryHoldingHands(motionActionContext(body, {}), "box"), []);
});
