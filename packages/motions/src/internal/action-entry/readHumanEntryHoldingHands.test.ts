import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readHumanEntryHoldingHands } from "./readHumanEntryHoldingHands";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

test("readHumanEntryHoldingHands lists the hands holding the prop, left first", async () => {
  const body: IAutoMovieMotionHumanBody = await BODY;
  assert.deepEqual(readHumanEntryHoldingHands(motionActionContext(body, {}, { holds: { left: "box", right: "box" } }), "box"), ["left", "right"]);
  assert.deepEqual(readHumanEntryHoldingHands(motionActionContext(body, {}, { holds: { right: "box", left: "cup" } }), "box"), ["right"]);
  assert.deepEqual(readHumanEntryHoldingHands(motionActionContext(body, {}), "box"), []);
});
