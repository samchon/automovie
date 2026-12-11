import { requireMotionValue } from "../internal/test/motions/requireMotionValue";
import { nclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLeadAnimal,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { GripGeometryFixture } from "../internal/test/motions/authoring/GripGeometryFixture";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";
import { AutoMovieMotionHumanAnimalLeading } from "./AutoMovieMotionHumanAnimalLeading";
import { isHumanMotionAbort } from "../internal/human-refusal-diagnostics/humanMotionAbort";

/**
 * Keep the handler's hand on a lead frame supplied by an independent motion.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The fixture supplies the articulated lead frame, and the cases cover the timed grip and an unavailable site.
 * @evidence contracts/development/testing.md#behavioral-verification The public overlay prepares a plan on a stored body with an explicitly posed lead site.
 * @evidence contracts/development/testing.md#independent-expectations A half-second approach and release on a two-second clock put the grip at 0.5 s and the release at 1.5 s. The animal remains owned by its independent motion.
 */
test("the handler's authored grip reads the live lead through release", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const rail: IAutoMovieMotionHumanProp = GripGeometryFixture.stockRail();
  const site: IAutoMovieAffordance = { ...rail.affordances![0]!, id: "lead", kind: "rein" };
  const x: number = body.poseResolution.resolveMap(entry.entry.pose)[
    AutoMovieEngineBoneIndex.rightUpperArm
  ]!.worldPosition.x;
  const frame: IAutoMovieRigidTransform = {
    ...rail.frame,
    position: { ...rail.frame.position, x },
  };
  const movement = (time: number): IAutoMovieRigidTransform => ({
    ...frame,
    position: { ...frame.position, z: frame.position.z + 0.02 * time },
  });
  const prop: IAutoMovieMotionHumanProp = {
    ...rail,
    subject: "animal",
    frame,
    motion: movement,
    points: {
      lead: { point: site.frame.translation, normal: { x: 0, y: 1, z: 0 } },
    },
    affordances: [site],
    point: () => (time: number): IAutoMovieMotionHumanProp.IPlacedPoint => {
      const posed: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(
        movement(time),
      )({ position: site.frame.translation, rotation: site.frame.rotation });
      return { point: posed.position, rotation: posed.rotation, normal: { x: 0, y: 1, z: 0 } };
    },
  };
  const params: IAutoMovieMotionHumanLeadAnimal = {
    on: "animal", hand: "right", duration: 2, transition: 0.5,
  };
  const context = motionActionContext(body, params, { props: [prop] });
  const plan: IAutoMovieMotionHumanPrepared =
    requireMotionValue(AutoMovieMotionHumanAnimalLeading.leadAnimal(context));
  assert.ok(plan.overlay);
  assert.equal(plan.decisive, "grip");
  assert.ok(nclose(plan.events.find(({ name }) => name === "grip")!.time, 0.5));
  assert.ok(nclose(plan.events.find(({ name }) => name === "release")!.time, 1.5));
  assert.ok(plan.inputs.some(({ target }) =>
    target.type === "site" && target.entity === "animal" && target.site === "lead",
  ));
  const grip: IAutoMovieMotionHumanPreparedContact | undefined =
    plan.contacts.find(({ part, kind }) => part === "rightHand" && kind === "grip");
  assert.ok(grip?.support.kind === "prop" && grip.support.subject === "animal");
  assert.equal(grip.support.carries, false);
  assert.deepEqual(plan.holds, []);
  assert.throws(
    () => AutoMovieMotionHumanAnimalLeading.leadAnimal({
      ...context, params: { ...params, point: "absent" },
    }),
    (error: unknown): boolean =>
      isHumanMotionAbort(error) &&
      error.kind === "affordance" && error.axis === "on",
  );
});
