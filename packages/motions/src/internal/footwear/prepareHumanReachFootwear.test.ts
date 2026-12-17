import { nclose } from "@automovie/config";
import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionPropWear,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareWardrobeGrip } from "../apparel/hands/prepareWardrobeGrip";
import { prepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import { footwearEntryFixture } from "../test/motions/authoring/footwearEntryFixture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanReachFootwear } from "./prepareHumanReachFootwear";
import { wardrobeFootMaterial } from "./wardrobeFootMaterial";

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
  const clock: IAutoMovieMotionHumanReach.IThreadMeasure = {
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
  // Read the shell from the displayed hand and its custody displacement.
  // A clear hand alone can still carry the upper through the planted ankle.
  const ready = plan.events.find(({ name }) => name === "footwearReady");
  const grip = plan.contacts.find(({ kind }) => kind === "grip")?.inHand;
  assert.ok(ready && grip && ready.time < opening);
  const frame = prepareWardrobeGrip(body, "left");
  const attached = AutoMovieCoreRigidTransform.prepareRelative(frame(entry.entry.posture))(shoe.frame);
  const check = wardrobeFootMaterial(entry, "left", "right", shoe, shoe.frame);
  const plant = prepareHumanColliderPlacementPlace(
    body.colliders.segments.filter(({ bone }) => bone === "leftFoot" || bone === "leftToes"),
    ({ shapes }) => shapes.flatMap((shape) => shoe.shapes!.map((part) =>
      AutoMovieCorePhysics.prepareShapePairContact(shape, part))),
  );
  for (const time of [opening, ready.time, (opening + ready.time) / 2]) {
    const posture = plan.posture(time);
    const hand: IAutoMovieRigidTransform = frame(posture);
    const moved = AutoMovieCoreRigidTransform.prepareCompose(hand)(grip(time / clear, hand));
    const shell: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareCompose(moved)(attached);
    const foot = plant(display(posture).bones);
    assert.ok(foot.some(({ prepared }) => prepared.length > 0));
    for (const { prepared, pose } of foot)
      for (const contact of prepared)
        assert.ok(contact(pose, shell).distance >= 0, `planted foot inside footwear at ${time} s`);
  }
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
    const posture = plan.posture(time);
    const bones = display(posture).bones;
    if (time <= clear) {
      const hand: IAutoMovieRigidTransform = frame(posture);
      const moved = AutoMovieCoreRigidTransform.prepareCompose(hand)(grip(time / clear, hand));
      const shell: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareCompose(moved)(attached);
      assert.equal(check(bones, shell, true), undefined, `material penetration at ${time} s`);
    }
    const depth: number = excess(bones);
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
