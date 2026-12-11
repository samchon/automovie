import assert from "node:assert/strict";
import { test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanUseTool,
  IAutoMovieMotionTargetPoint,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";
import { testAffordance } from "../internal/test/motions/testAffordance";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanEvaluator } from "../perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanToolUse } from "./AutoMovieMotionHumanToolUse";

/**
 * Drive upward into a ceiling while staying on the entered foot plants.
 *
 * @evidence contracts/development/testing.md#behavioral-verification The template is entered with a held screwdriver on two canonical bodies.
 * @evidence contracts/development/testing.md#independent-expectations The tip reaches the authored point with the shaft pointing upward and the entry foot plants intact. An unreachable point reports its height.
 */
test("useTool drives into a ceiling and refuses an unreachable height", async () => {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const face: IAutoMovieVector3 = { x: 0, y: 0.24, z: 0 };
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const driver: IAutoMovieMotionHumanProp = {
    subject: "driver",
    frame,
    points: {},
    affordances: [
      testAffordance("grip", "handle", frame.position, frame.rotation, {
        grip: "power",
        aperture: 0.03,
        length: 0.09,
      }),
      testAffordance("face", "surface", face),
    ],
  };
  for (const person of ["m-average", "f-small"] as const) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(person);
    const options: motionActionContext.IOptions = {
      props: [driver],
      holds: { right: driver.subject },
      carried: { right: frame },
    };
    const on: IAutoMovieMotionTargetPoint = {
      kind: "point",
      frame: "world",
      at: {
        x: -0.16,
        y: body.measure.stature + 0.04,
        z: 0.22,
      },
      normal: { x: 0, y: -1, z: 0 },
    };
    const params: IAutoMovieMotionHumanUseTool.IParams = {
      tool: "screwdriver",
      prop: driver.subject,
      hand: "right",
      count: 2,
      on,
    };
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanUseTool.IParams> =
      motionActionContext(body, params, options);
    const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanToolUse.useTool(context);
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
    const display: ReturnType<typeof motionActionContext.prepareDisplay> =
      motionActionContext.prepareDisplay(body);
    const entry: IAutoMovieResolvedBones = body.poseResolution.resolveMap(context.entry.pose);
    for (const cue of ["contact1", "contact2"] as const) {
      const time: number | undefined = plan.events.find(({ name }) => name === cue)?.time;
      assert.ok(time !== undefined, cue);
      const { bones } = display(read(time, [], undefined, context.entry.posture));
      const hand: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex.rightHand]!;
      const shown: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        hand.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(hand.worldRotation, face),
      );
      const shaft: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        hand.worldRotation,
        up,
      );
      assert.ok(
        AutoMovieEngineVector3.distance(shown, on.at) <= 0.01,
        `${person} ${cue} meets the screw`,
      );
      assert.ok(
        (AutoMovieEngineVector3.angleBetween(shaft, up) * 180) / Math.PI <=
          AutoMovieEngineFilmTolerance.SITE_ATTITUDE,
        `${person} ${cue} drives along the ceiling normal`,
      );
      for (const side of ["leftFoot", "rightFoot"] as const) {
        const index: number = AutoMovieEngineBoneIndex[side];
        assert.ok(
          AutoMovieEngineVector3.distance(bones[index]!.worldPosition, entry[index]!.worldPosition) <=
            AutoMovieEngineFilmTolerance.SLIP,
          `${person} ${cue} keeps its ${side} plant`,
        );
      }
    }
    const height: number = body.measure.stature + 1;
    const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => AutoMovieMotionHumanToolUse.useTool({
        ...context,
        params: { ...params, on: { ...on, at: { ...on.at, y: height } } },
      }),
    );
    assert.deepEqual([refused?.kind, refused?.axis, refused?.value], ["reach", "on", height]);
  }
});
