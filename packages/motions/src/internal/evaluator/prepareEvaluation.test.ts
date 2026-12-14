import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { placed } from "../part-composition/compose-human-segment/placed";
import { prepareHumanAuthoringResult } from "../part-composition/prepareHumanAuthoringResult";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { preparedMotion } from "../test/motions/preparedMotion";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import type { IHumanEvaluated } from "./IHumanEvaluated";
import { prepareEvaluation } from "./prepareEvaluation";
import type { Sample } from "./Sample";

describe("prepareEvaluation", () => {
  test("a continuing grip keeps its closed fingers except where a digit track moves one", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const motion: IAutoMovieMotionHumanPrepared = {
      ...preparedMotion.of([{
        type: "joint",
        bone: "rightIndexProximal",
        start: 0.25,
        end: 0.75,
        blend: "replace",
        angles: { times: [0.25], width: 3, degree: 0, coefficients: [10, 0, 0] },
      }]),
      contacts: [{
        kind: "grip", part: "rightHand", start: 0, end: 1,
        support: { kind: "prop", subject: "needle" },
      }],
      holds: [{
        side: "right", prop: "needle", start: 0,
        fingers: { rightMiddleProximal: [60, 0, 0], rightIndexProximal: [40, 0, 0] },
      }],
    };
    function compose(part: IAutoMovieMotionHumanPrepared): IAutoMovieMotionHumanPrepared {
      return requireMotionValue(prepareHumanAuthoringResult({ subject: "a", body }, {
        phases: { end: 1, events: () => [], uses: [] },
        base: preparedMotion.part(),
        parts: [part],
      }));
    }
    const prepared: IAutoMovieMotionHumanPrepared = compose(motion);
    const sample: Sample = prepareEvaluation(body, prepared, false, motion.end);
    const film: Sample = prepareEvaluation(body, {
      ...prepared, ...placed({ entry: 1, offset: 2 }, prepared, prepared.tracks),
      end: 3,
    }, false);
    for (const time of [1, 0.5, 0, 0.75, 0.25, 0.5]) {
      const pose: IAutoMovieMotionHumanPosture = sample(time, [], ["rightHand"]).posture;
      assert.equal(pose.joints.rightMiddleProximal?.[0], 60);
      assert.equal(pose.joints.rightIndexProximal?.[0], time >= 0.25 && time < 0.75 ? 10 : 40);
      assert.deepEqual(film(time + 2, [], ["rightHand"]).posture.joints, pose.joints);
    }
    assert.equal(sample(0.5, [], ["leftHand"]).posture.joints.rightMiddleProximal, undefined);
    const later: Sample = prepareEvaluation(body, compose({
      ...motion, holds: [{ ...motion.holds[0]!, start: 0.5 }],
    }), false, motion.end);
    assert.equal(later(0, []).posture.joints.rightMiddleProximal, undefined);
  });

  test("evaluates degree-1 joint polynomials without mutating beneath or aliasing samples", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const motion = preparedMotion.of([
      {
        type: "joint",
        bone: "head",
        start: 0,
        end: 1,
        blend: "replace",
        angles: {
          times: [0, 1],
          width: 3,
          degree: 1,
          coefficients: [4, 8, -2, 4, 0, 0],
        },
      },
    ]);
    const beneath: IAutoMovieMotionHumanPosture = {
      root: { x: 2, y: 0, z: 3 },
      yaw: 15,
      pitch: 0,
      roll: 0,
      joints: { head: [1, 0, 0], leftLowerArm: [34, 0, 0] },
      limbs: {},
    };
    const sample: Sample = prepareEvaluation(body, motion, true);
    const late: IHumanEvaluated = sample(0.75, [], undefined, beneath);
    const early: IHumanEvaluated = sample(0.25, [], undefined, beneath);

    // 4 + 8 * 0.75 = 10, -2 + 4 * 0.75 = 1; at 0.25 s: 6 and -1.
    assert.ok(Math.abs(late.posture.joints.head![0] - 10) <= 1e-12);
    assert.ok(Math.abs(late.posture.joints.head![1] - 1) <= 1e-12);
    assert.ok(Math.abs(early.posture.joints.head![0] - 6) <= 1e-12);
    assert.ok(Math.abs(early.posture.joints.head![1] - -1) <= 1e-12);
    assert.deepEqual(late.posture.joints.leftLowerArm, [34, 0, 0]);
    assert.deepEqual(beneath.joints, { head: [1, 0, 0], leftLowerArm: [34, 0, 0] });
    assert.deepEqual(late.closed, []);
    assert.notEqual(late.closed, early.closed);
    assert.notEqual(late.posture, early.posture);
  });
});
