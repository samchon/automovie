import type { IAutoMovieMotionHumanGaze } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { HUMAN_GAZE_SHARES } from "./HUMAN_GAZE_SHARES";
import { HUMAN_GAZE_TIMING } from "./HUMAN_GAZE_TIMING";
import { prepareHumanGazeRequest } from "./prepareHumanGazeRequest";

/** The timing every recruit reads. */
const TIMING: readonly string[] = ["gaze.saccadeBase", "gaze.saccadeRate", "gaze.turnBase", "gaze.turnRate"];

async function request(recruit: IAutoMovieMotionHumanGaze.Recruit, cued: boolean) {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  return prepareHumanGazeRequest(context, recruit, cued);
}

test("reads and reports only the shares the recruited parts use", async () => {
  const keys = async (recruit: IAutoMovieMotionHumanGaze.Recruit): Promise<string[]> =>
    (await request(recruit, false)).uses.map((use) => use.key);
  assert.deepEqual(await keys("eyes"), ["gaze.eyeShare", ...TIMING]);
  assert.deepEqual(await keys("head"), ["gaze.eyeShare", "gaze.headShare", "gaze.headDown", "gaze.headUp", ...TIMING]);
  const trunk: string[] = [
    "gaze.eyeShare",
    "gaze.headShare",
    "gaze.headDown",
    "gaze.headUp",
    "gaze.trunkYaw",
    "trunk.twist.thoracic",
    "trunk.twist.lumbar",
    ...TIMING,
  ];
  assert.deepEqual(await keys("trunk"), trunk);
  assert.deepEqual(await keys("auto"), trunk);
});

test("leaves an unread share at zero and carries the published values", async () => {
  const eyes = await request("eyes", false);
  assert.deepEqual(eyes.shares, { eyes: HUMAN_GAZE_SHARES.eyes, head: 0, down: 0, up: 0, trunk: 0, thoracic: 0, lumbar: 0 });
  assert.deepEqual((await request("auto", false)).shares, HUMAN_GAZE_SHARES);
  assert.deepEqual(eyes.timing, HUMAN_GAZE_TIMING);
});

test("delays the head and trunk only for a cued gaze the head joins", async () => {
  // Zangemeister and Stark: 25 to 40 ms, the default its midpoint.
  const cued = await request("head", true);
  assert.equal(cued.lag, 0.0325);
  assert.equal(cued.uses.at(-1)!.key, "gaze.cuedLag");
  assert.equal((await request("head", false)).lag, 0);
  const eyes = await request("eyes", true);
  assert.equal(eyes.lag, 0);
  assert.ok(eyes.uses.every((use) => use.key !== "gaze.cuedLag"));
});
