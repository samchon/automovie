import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { readHumanEntryHoldingHands } from "./readHumanEntryHoldingHands";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

test("readHumanEntryHoldingHands lists the hands holding the prop, left first", async () => {
  const body: IAutoMovieMotionHumanBody = await BODY;
  assert.deepEqual(readHumanEntryHoldingHands(motionActionContext(body, {}, { holds: { left: "box", right: "box" } }), "box"), ["left", "right"]);
  assert.deepEqual(readHumanEntryHoldingHands(motionActionContext(body, {}, { holds: { right: "box", left: "cup" } }), "box"), ["right"]);
  assert.deepEqual(readHumanEntryHoldingHands(motionActionContext(body, {}), "box"), []);
});
