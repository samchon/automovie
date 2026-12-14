import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { requireMotionValue } from "../test/motions/requireMotionValue";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

import { everydayShiftStandingWeight } from "./everydayShiftStandingWeight";

type Params = Parameters<typeof everydayShiftStandingWeight>[0]["params"];

describe("everydayShiftStandingWeight", () => {
  test("lasts the transfer, the hold and the return when each is authored", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const motion: Extract<ReturnType<typeof everydayShiftStandingWeight>, { success: true }>["value"] = requireMotionValue(everydayShiftStandingWeight(motionActionContext<Params>(body, { by: 0.05, duration: 0.6, hold: 1.2, returnDuration: 0.4 })));
    assert.ok(nclose(motion.end, 0.6 + 1.2 + 0.4), `${motion.end}`);
    assert.ok(motion.events.some(({ name }) => name === "returned"));
  });

  test("ends on the shifted hold without a return", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const motion: Extract<ReturnType<typeof everydayShiftStandingWeight>, { success: true }>["value"] = requireMotionValue(everydayShiftStandingWeight(motionActionContext<Params>(body, { by: -0.04, duration: 0.5, hold: 0.25 })));
    assert.ok(nclose(motion.end, 0.75), `${motion.end}`);
    assert.ok(!motion.events.some(({ name }) => name === "returned"));
  });

  test("refuses a zero shift, a non-positive transfer or return and a negative hold on their axes", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const [params, axis] of [
      [{ by: 0 }, "by"],
      [{ by: 0.05, duration: 0 }, "duration"],
      [{ by: 0.05, hold: -0.1 }, "hold"],
      [{ by: 0.05, returnDuration: 0 }, "returnSeconds"],
    ] as const) {
      const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(
        everydayShiftStandingWeight(motionActionContext<Params>(body, params)),
      );
      assert.equal(refusal?.axis, axis);
    }
  });

  test("preserves an active entered standing posture under the lateral shift", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const baseCtx = motionActionContext<Params>(body, { by: 0.04, duration: 0.5, hold: 0.25 });
    const activeCtx = {
      ...baseCtx,
      entry: {
        ...baseCtx.entry,
        pose: {
          ...baseCtx.entry.pose,
          joints: [
            ...baseCtx.entry.pose.joints.filter((j) => j.bone !== "rightUpperArm"),
            { bone: "rightUpperArm" as const, flexion: 65, abduction: 15, twist: 0 },
          ],
        },
      },
    };
    const motion = requireMotionValue(everydayShiftStandingWeight(activeCtx));
    const rightArmTrack = motion.tracks.find(
      (t) => t.type === "joint" && t.bone === "rightUpperArm",
    );
    assert.ok(rightArmTrack !== undefined && rightArmTrack.type === "joint");
    assert.equal(rightArmTrack.entered, true);
    assert.equal(rightArmTrack.angles.degree, 0);
    assert.ok(
      Math.abs(rightArmTrack.angles.coefficients[0]! - 65) <= 1e-6,
      `expected raised rightUpperArm flexion ~65 deg, got ${rightArmTrack.angles.coefficients[0]}`,
    );
  });
});
