import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { leadTargets } from "./leadTargets";

test("an explicit approach times a free base coordinate only up to the wish", (): void => {
  const coordinate = { body: "arm", of: "h0", axis: "turn" };
  const key = (at: string, value: number) => ({
    at: atMoment(at), values: [{ of: "h0", axis: "turn", value, rate: 0 }],
  });
  for (const mode of ["plain", "timed", "kept"]) {
    withTimed({
      ...TRIAL_SETTING, id: "timed-arm", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("reach", 1), momentAt("end", 2),
        {
          ...baseOf("bend", "arm", spanOf(atMoment("begin")), [key("begin", 0), key("reach", 60), key("end", 0)]),
          ...(mode === "kept" ? { correction: { by: [] } } : {}),
        },
        {
          ...goalOnValue({ id: "reachGoal", at: atMoment("reach"), ...coordinate, value: 60, spread: 0 }),
          ...(mode === "plain" ? {} : { approach: { from: atMoment("begin"), own: [{ coordinate, later: 0.25 }] } }),
        },
      ],
    }, (timed) => {
      const first = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, 0));
      const { plans, movement } = leadTargets(timed, first, 0);
      if (mode !== "timed") {
        assert.equal(plans.length, 0);
        return;
      }
      assert.equal(plans.length, 1);
      assert.equal(plans[0]!.meets[0]!.time.begin, 0.25);
      assert.equal(plans[0]!.until, 1);
      for (const [second, value] of [[0.25, 0], [1, 60], [2, 0]] as const) {
        const pose = acceptStaged(readPose({
          passes: timed.passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second, side: "left",
        }));
        near(pose.bodies[0]!.values[0]!, value, TRIAL_SETTING.tolerance.angle, `angle at ${second}`);
      }
    });
  }
});
