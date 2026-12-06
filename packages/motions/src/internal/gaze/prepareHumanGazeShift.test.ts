import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { HUMAN_GAZE_SHARES } from "./HUMAN_GAZE_SHARES";
import { HUMAN_GAZE_TIMING } from "./HUMAN_GAZE_TIMING";
import { prepareHumanGazeDirection } from "./prepareHumanGazeDirection";
import { prepareHumanGazeSaccade } from "./prepareHumanGazeSaccade";
import { prepareHumanGazeShift } from "./prepareHumanGazeShift";
import { prepareHumanGazeTurn } from "./prepareHumanGazeTurn";
import { prepareSplitHumanGaze } from "./prepareSplitHumanGaze";

describe("prepareHumanGazeShift", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {}, {});
  const posture = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
  const read = { shares: HUMAN_GAZE_SHARES, timing: HUMAN_GAZE_TIMING, lag: 0, uses: [] };
  const at = { x: 3, y: 2.5, z: 2 };
  const target: IAutoMovieMotionFrameTarget = { type: "world", transform: { position: at, rotation: { x: 0, y: 0, z: 0, w: 1 } } };

  test("splits the measured direction among the eyes, head and trunk and times each from its own amplitude", () => {
    const shift = prepareHumanGazeShift(context, { target }, read)(0, posture);
    const direction = prepareHumanGazeDirection(body)(posture, at);
    const split = prepareSplitHumanGaze("auto", HUMAN_GAZE_SHARES)(direction.yaw, direction.pitch);
    assert.deepEqual(shift.split, split);
    assert.equal(shift.measured.yaw, direction.yaw);
    assert.equal(shift.measured.pitch, direction.pitch);
    assert.deepEqual(shift.measured.head, prepareHumanGazeTurn(HUMAN_GAZE_TIMING)(Math.hypot(split.head.yaw, split.head.pitch)));
    assert.deepEqual(shift.measured.trunk, prepareHumanGazeTurn(HUMAN_GAZE_TIMING)(split.trunk));
  });

  test("saturates the eyes' saccade at twice their share however far the target lies", () => {
    const shift = prepareHumanGazeShift(context, { target }, read)(0, posture);
    const direction = prepareHumanGazeDirection(body)(posture, at);
    assert.deepEqual(
      shift.measured.eyes,
      prepareHumanGazeSaccade(HUMAN_GAZE_TIMING)(Math.min(Math.hypot(direction.yaw, direction.pitch), 2 * HUMAN_GAZE_SHARES.eyes)),
    );
  });

  test("measures from the entry posture when none is given", () => {
    const shift = prepareHumanGazeShift(context, { target }, read);
    assert.deepEqual(shift(0), shift(0, context.entry.posture));
  });
});
