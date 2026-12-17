import assert from "node:assert/strict";
import { test } from "vitest";
import { nclose, qclose, vclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanColliderPlacementPlace } from "../../collider-placement/prepareHumanColliderPlacementPlace";
import { prepareWardrobeFoot } from "../../footwear/prepareWardrobeFoot";
import { wardrobeFootMaterial } from "../../footwear/wardrobeFootMaterial";
import { footwearEntryFixture } from "../../test/motions/authoring/footwearEntryFixture";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";

test("placing a held shoe before donning clears the lap and preserves the hook", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { entry, shoe, held } = footwearEntryFixture(body, "resting");
  const display: ReturnType<typeof motionActionContext.prepareDisplay> =
    motionActionContext.prepareDisplay(body);
  const before: IAutoMovieResolvedBones = display(held).bones;
  const wrist: number = AutoMovieCoreBoneIndex.leftHand;
  const attached: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareRelative(
    AutoMovieCoreRigidTransform.bone(before[wrist]!),
  )(shoe.frame);
  const check: ReturnType<typeof wardrobeFootMaterial> =
    wardrobeFootMaterial(entry, "left", "right", shoe);
  // The unladen hand rests on the thigh. Attaching the shoe only after
  // seating puts the sole through the lap, even before any arm motion.
  const overlap: ReturnType<typeof check> = check(before, shoe.frame, true);
  assert.ok(overlap && overlap.gap < -AutoMovieCoreFilmTolerance.RIGID);
  assert.match(overlap.parts, /Leg.*shoe\/sole/);
  const refused: ReturnType<typeof prepareWardrobeFoot> = prepareWardrobeFoot(
    { ...entry, params: { prop: shoe.subject } }, "right", "left", false,
  );
  assert.ok(!refused.success);
  assert.equal(refused.errors[0]?.path, "material");
  assert.ok(nclose(refused.errors[0]?.location?.filmTime ?? NaN, entry.offset, 0));
  const carrying: ReturnType<typeof footwearEntryFixture> = footwearEntryFixture(body);
  assert.deepEqual(
    carrying.entry.entry.supports.map(({ part, kind }) => [part, kind]),
    entry.entry.supports.map(({ part, kind }) => [part, kind]),
  );
  assert.deepEqual(carrying.entry.entry.holds, entry.entry.holds);
  const initial = held.joints.leftUpperArm;
  const raised = carrying.held.joints.leftUpperArm;
  assert.ok(raised && initial && raised[1] > initial[1]);
  assert.ok(nclose(raised[0], initial[0], 0) && nclose(raised[2], initial[2], 0));
  for (const part of Object.keys(held.joints) as AutoMovieHumanoidBone[]) {
    if (part === "leftUpperArm") continue;
    const angles = held.joints[part];
    if (angles !== undefined)
      assert.ok(angles.every((angle, axis) =>
        nclose(angle, carrying.held.joints[part]?.[axis] ?? NaN, 0)));
  }
  const after: IAutoMovieResolvedBones = display(carrying.held).bones;
  const frame: IAutoMovieRigidTransform = carrying.shoe.frame;
  const offset: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareRelative(
    AutoMovieCoreRigidTransform.bone(after[wrist]!),
  )(frame);
  // Only rigid-frame roundoff is allowed in the attachment and supports.
  assert.ok(vclose(offset.position, attached.position, 1e-12));
  assert.ok(qclose(offset.rotation, attached.rotation, 1e-12));
  assert.equal(check(after, frame, true), undefined);
  const pull = carrying.shoe.shapes?.find(({ id }) => id === "pull");
  assert.ok(pull);
  for (const bone of [
    "hips", "leftUpperLeg", "rightUpperLeg", "leftLowerLeg", "rightLowerLeg", "leftFoot", "rightFoot",
  ] as const) {
    const index: number = AutoMovieCoreBoneIndex[bone];
    assert.ok(vclose(after[index]!.worldPosition, before[index]!.worldPosition, 1e-12));
    assert.ok(qclose(after[index]!.worldRotation, before[index]!.worldRotation, 1e-12));
  }
  const place: ReturnType<typeof prepareHumanColliderPlacementPlace> =
    prepareHumanColliderPlacementPlace(body.colliders.segments);
  let gap: number = Infinity;
  for (const part of place(after)) {
    if (!/^left(Index|Middle|Ring|Little)/.test(part.bone)) continue;
    for (const shape of part.shapes)
      gap = Math.min(gap, AutoMovieCorePhysics.preparePhysicalShapePairDistance(
        shape, pull,
      )(part.pose, frame));
  }
  assert.ok(gap >= -AutoMovieCoreFilmTolerance.RIGID && gap <= AutoMovieCoreFilmTolerance.SITE);
});
