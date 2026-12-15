import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import { footwearEntryFixture } from "../test/motions/authoring/footwearEntryFixture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanReachFootwear } from "./prepareHumanReachFootwear";

test("the admitted threading plan transfers its shoe to the foot at clearance", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { entry, shoe }: ReturnType<typeof footwearEntryFixture> = footwearEntryFixture(body);
  const opening: number = 2.1552;
  const clear: number = opening + 0.7056;
  const end: number = clear + 1.34;
  const plan: IAutoMovieMotionHumanActionPlan = requireMotionValue(prepareHumanReachFootwear(
    entry,
    { garment: shoe.subject, limb: "rightLeg", opening: "opening", direction: "on" },
    { opening, clear, end },
  ));
  assert.deepEqual(plan.wears, [{ prop: shoe.subject, bone: "rightFoot", start: clear / end }]);
  // Measure the displayed arm against the posed body throughout the approach,
  // insertion and withdrawal, including the off-grid custody boundaries.
  const display: ReturnType<typeof motionActionContext.prepareDisplay> =
    motionActionContext.prepareDisplay(body);
  // The arm audit measures each probe from its own anatomical rest depth.
  // Include the fingers and every obstacle, even the opposite arm.
  const bones: AutoMovieHumanoidBone[] = body.tangle.parts.map(
    ({ bone }: (typeof body.tangle.parts)[number]): AutoMovieHumanoidBone => bone,
  );
  const excess: ReturnType<typeof prepareArm> = prepareArm(body, "left", {
    segments: bones,
    obstacles: bones,
    allowance: AutoMovieCoreFilmTolerance.SELF,
  });
  // The approach crossed the supporting thigh between audit frames at
  // 1.064 s on the natural clock and 1.277 s on this extended clock.
  const times: number[] = [end, clear, opening, 1.277, 1.064 * (opening / 1.796)];
  for (let frame: number = 0; frame / 30 < end; ++frame) times.push(frame / 30);
  for (const time of times) {
    const depth: number = excess(display(plan.posture(time)).bones);
    assert.equal(depth, 0, `arm penetration at ${time} s`);
  }
});
