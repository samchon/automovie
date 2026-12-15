import { nclose } from "@automovie/config";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionPropWear,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanThreadMeasure } from "../apparel/overhead/IHumanThreadMeasure";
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
  const props: Parameters<typeof prepareHumanReachFootwear>[1] = {
    garment: shoe.subject, limb: "rightLeg", opening: "opening", direction: "on",
  };
  let reads: number = 0;
  let transfer: number = clear;
  const clock: IHumanThreadMeasure = {
    get opening(): number { ++reads; return opening; },
    get clear(): number { ++reads; return transfer; },
    get end(): number { ++reads; return end; },
  };
  let colliderReads: number = 0;
  const observed: typeof entry = {
    ...entry,
    body: {
      ...body,
      get colliders(): IAutoMovieMotionHumanBody["colliders"] {
        ++colliderReads;
        return body.colliders;
      },
    },
  };
  const prepared: ReturnType<typeof prepareHumanReachFootwear> =
    prepareHumanReachFootwear(observed, props, clock);
  // Two endpoint checks and one three-key placement across all routes.
  assert.ok(reads >= 3 && reads <= 5, `clock reads across candidate paths: ${reads}`);
  const placedReads: number = reads;
  assert.ok(colliderReads > 0);
  const placedColliders: number = colliderReads;
  const plan: IAutoMovieMotionHumanActionPlan = requireMotionValue(prepared);
  transfer = end;
  assert.equal(plan.wears?.length, 1);
  const wear: IAutoMovieMotionPropWear | undefined = plan.wears?.[0];
  assert.ok(wear);
  const { start, ...attachment }: IAutoMovieMotionPropWear = wear;
  assert.deepEqual(attachment, { prop: shoe.subject, bone: "rightFoot" });
  assert.ok(nclose(start, clear / end, 0));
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
  const times: number[] = [end, clear, opening, 1.277, 1.064 * (opening / 1.796), clear, end, opening];
  for (let frame: number = 0; frame / 30 < end; ++frame) times.push(frame / 30);
  for (const time of times) {
    const depth: number = excess(display(plan.posture(time)).bones);
    assert.equal(depth, 0, `arm penetration at ${time} s`);
  }
  assert.equal(reads, placedReads, "sampling must not read the placement clock again");
  assert.equal(colliderReads, placedColliders, "posture reads must not rebind collision geometry");
  const changed: ReturnType<typeof prepareHumanReachFootwear> =
    prepareHumanReachFootwear(observed, props, clock);
  assert.ok(!changed.success);
  assert.equal(changed.errors[0]?.axis, "times");
  assert.equal(colliderReads, placedColliders, "a rejected clock needs no collision geometry");
});
