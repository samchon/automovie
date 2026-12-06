import type { IAutoMovieMotionHumanGaze } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanGazeShares } from "./IHumanGazeShares";
import { HUMAN_GAZE_SHARES } from "./HUMAN_GAZE_SHARES";
import { prepareSplitHumanGaze } from "./prepareSplitHumanGaze";

/** Round shares: the eyes lead 10 degrees, the head turns 40 and tips 20 down or 30 up, the trunk 25. */
const SHARES: IHumanGazeShares = { eyes: 10, head: 40, down: 20, up: 30, trunk: 25, thoracic: 0.6, lumbar: 0.4 };

test("leads with the eyes, fills the head's share, the trunk's, and leaves the rest to the eyes", () => {
  const split = prepareSplitHumanGaze("auto", SHARES);
  // 100 degrees left: 40 to the head, 25 to the trunk, the eyes the other 35.
  assert.deepEqual(split(100, 0), { eyes: { yaw: 35, pitch: 0 }, head: { yaw: 40, pitch: 0 }, trunk: 25 });
  // 60 degrees right: the head's 40 and the trunk only the 10 beyond the eyes' lead.
  assert.deepEqual(split(-60, 0), { eyes: { yaw: -10, pitch: 0 }, head: { yaw: -40, pitch: 0 }, trunk: -10 });
});

test("tips the head within its downward and upward shares", () => {
  const split = prepareSplitHumanGaze("auto", SHARES);
  // 35 down: the eyes lead 10, the head takes 20, the eyes the other 5.
  assert.deepEqual(split(0, 35).head, { yaw: 0, pitch: 20 });
  assert.equal(split(0, 35).eyes.pitch, 15);
  // 50 up: the head takes its 30 up, the eyes the other 20.
  assert.deepEqual(split(0, -50).head, { yaw: 0, pitch: -30 });
  assert.equal(split(0, -50).eyes.pitch, -20);
});

test("keeps the trunk out for the head and everything in the eyes for the eyes", () => {
  assert.deepEqual(prepareSplitHumanGaze("head", SHARES)(100, 0), {
    eyes: { yaw: 60, pitch: 0 },
    head: { yaw: 40, pitch: 0 },
    trunk: 0,
  });
  const eyes: IAutoMovieMotionHumanGaze.ISplit = prepareSplitHumanGaze("eyes", SHARES)(100, -50);
  assert.deepEqual(eyes, { eyes: { yaw: 100, pitch: -50 }, head: { yaw: 0, pitch: 0 }, trunk: 0 });
});

test("gives the trunk what a right angle leaves past the published eye and head shares", () => {
  const split = prepareSplitHumanGaze();
  const trunk: number = 90 - HUMAN_GAZE_SHARES.eyes - HUMAN_GAZE_SHARES.head;
  assert.equal(split(90, 0).trunk, trunk);
  assert.equal(split(-90, 0).trunk, -trunk);
});
