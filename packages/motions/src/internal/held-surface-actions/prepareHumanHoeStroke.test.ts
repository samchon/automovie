import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanEvaluator, AutoMovieMotionHumanPosture } from "../../index";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { ZERO } from "../reference-frames/ZERO";
import { heldToolContext } from "../test/motions/heldToolContext";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanHoeStroke } from "./prepareHumanHoeStroke";

describe("prepareHumanHoeStroke", () => {
  // The same long shaft and grip serve both draws. Its blade lies 90 cm
  // down and 50 cm ahead of the wrist when the draw starts.
  async function draw(drop: number, pull: number, expected: "admitted" | "refused"): Promise<void> {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const { body, entry }: IAutoMovieMotionHumanActionContext = fixture.context({});
    const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
      AutoMovieMotionHumanPosture.prepareDisplay(body);
    const bones: ReturnType<typeof body.poseResolution.prepareBones> =
      body.poseResolution.prepareBones(["rightHand"]);
    function hand(posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform {
      const wrist: IAutoMovieResolvedBone = bones.map(display(posture))[AutoMovieCoreBoneIndex.rightHand]!;
      return { position: wrist.worldPosition, rotation: wrist.worldRotation };
    }
    const wrist: IAutoMovieRigidTransform = hand(entry.posture);
    const start: IAutoMovieVector3 = AutoMovieCoreVector3.add(wrist.position, { x: 0, y: -0.9, z: 0.5 });
    const hoe: IAutoMovieMotionHumanProp = {
      subject: "tool",
      frame: { position: start, rotation: AutoMovieCoreQuaternion.identity() },
      points: { tip: { point: ZERO, normal: { x: 0, y: -1, z: 0 } } },
    };
    const grip: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareRelative(wrist)(hoe.frame);
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IHoeBed> =
      motionActionContext<AutoMovieMotionHumanTasks.IHoeBed>(body, {
        hoe: hoe.subject,
        blade: "tip",
        bed: { type: "world", transform: hoe.frame },
        raised: ZERO,
        bite: { x: 0, y: -drop, z: 0 },
        pullEnd: { x: 0, y: -drop, z: -pull },
        lifted: { x: 0, y: -drop + 0.05, z: -pull - 0.02 },
        lowerSeconds: 0.4,
        pullSeconds: 0.6,
        liftSeconds: 0.4,
      }, {
        posture: entry.posture,
        holds: { right: hoe.subject },
        props: [hoe],
        carried: { right: grip },
      });
    const prepared: ReturnType<typeof prepareHumanHoeStroke> = prepareHumanHoeStroke(context);
    if (expected === "refused") {
      const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(prepared);
      assert.equal(finding.kind, "reach");
      assert.match(finding.axis, /^path\.points\[\d+\]$/);
      assert.ok(!prepared.value?.inputs.some(({ name }) => name === "trace.right"));
      return;
    }
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(prepared);
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
    const inputs: IAutoMovieMotionFrameSample[] = [
      { transform: hoe.frame, velocity: ZERO, angularVelocity: ZERO, acceleration: ZERO },
    ];
    for (let frame: number = 0; frame <= Math.ceil(1.4 * 24); ++frame) {
      const t: number = Math.min(1.4, frame / 24);
      const shown: IAutoMovieRigidTransform = hand(read(t, inputs, undefined, entry.posture));
      const tip: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(shown)(grip.position);
      const expected: IAutoMovieVector3 = {
        x: start.x,
        y: start.y - drop * Math.min(1, t / 0.4) + 0.05 * Math.max(0, (t - 1) / 0.4),
        z: start.z - pull * Math.max(0, Math.min(1, (t - 0.4) / 0.6)) - 0.02 * Math.max(0, (t - 1) / 0.4),
      };
      const miss: number = AutoMovieCoreVector3.distance(tip, expected);
      assert.ok(miss <= AutoMovieCoreFilmTolerance.SITE, `blade missed by ${miss} m at ${t} s`);
    }
  }

  test("keeps the displayed blade on the draw between its marks", () => draw(0.05, 0.1, "admitted"));
  test("refuses a draw whose wrist reaches but turns the blade off the bed", () => draw(0.15, 0.2, "refused"));

  test("keeps the hoe in the hand that holds it through the draw", async () => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const plan: Parameters<typeof fixture.grips>[0] = requireMotionValue(prepareHumanHoeStroke(
      fixture.context<AutoMovieMotionHumanTasks.IHoeBed>({
        hoe: "tool",
        blade: "tip",
        bed: fixture.surface,
        raised: { x: 0, y: 0, z: 0 },
        bite: { x: 0, y: -0.01, z: 0.01 },
        pullEnd: { x: 0, y: -0.01, z: -0.01 },
        lifted: { x: 0, y: 0.01, z: -0.01 },
        lowerSeconds: 0.25,
        pullSeconds: 0.5,
        liftSeconds: 0.25,
      }),
    ));
    assert.ok(fixture.grips(plan, "tool", "right"), "the right hand grips the hoe over the act");
  });

  test("keeps only the entered base when no hand holds the hoe", async () => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const prepared: ReturnType<typeof prepareHumanHoeStroke> = prepareHumanHoeStroke(
      fixture.context<AutoMovieMotionHumanTasks.IHoeBed>({
        hoe: "absent",
        blade: "tip",
        bed: fixture.surface,
        raised: { x: 0, y: 0, z: 0 },
        bite: { x: 0, y: -0.01, z: 0.01 },
        pullEnd: { x: 0, y: -0.01, z: -0.01 },
        lifted: { x: 0, y: 0.01, z: -0.01 },
        lowerSeconds: 0.25,
        pullSeconds: 0.5,
        liftSeconds: 0.25,
      }),
    );
    assert.equal(readMotionFinding(prepared).axis, "effector.prop");
    assert.ok(prepared.value !== null, "the entered base remains as the refused prefix");
    assert.equal(prepared.value.decisive, undefined);
    assert.ok(!prepared.value.inputs.some(({ name }) => name.startsWith("trace.")));
  });
});
