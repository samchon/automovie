import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartAim,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanPosture } from "../../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { prepareHumanJointTrack } from "../../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import { heldToolContext } from "../../test/motions/heldToolContext";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareAim } from "./prepareAim";

type Instant = "start" | "end" | "aim";
type Props = IAutoMovieMotionHumanPartAim<Instant>["props"];

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const MARK: IAutoMovieVector3 = { x: 0.5, y: 1.5, z: 2 };

/** A second just inside the window, whose end belongs to what follows. */
const LAST: number = 1 - 1e-6;

describe("prepareAim", () => {
  test("the head's line passes through the mark at every second", async () => {
    const context = motionActionContext(await BODY, {});
    const part = requireMotionValue(
      prepareAim(context, clock(context), gaze(), "operands[0]"),
    );
    for (const time of [0, 0.3, 0.7, LAST])
      within(missed(context, part, time, "head", FORWARD, MARK), 1e-3, time);
  });

  test("the line stays on the mark while the trunk beneath turns", async () => {
    const standing = motionActionContext(await BODY, {});
    const context: IAutoMovieMotionHumanActionContext = {
      ...standing,
      beneath: [prepareHumanPart({
        tracks: [prepareHumanJointTrack({
          start: 0,
          end: 1,
          bone: "chest",
          blend: "replace",
          angles: [
            { type: "stop", time: 0, value: { x: 0, y: 0, z: 0 } },
            { type: "stop", time: 1, value: { x: 10, y: 0, z: 12 } },
          ],
        })],
      })],
    };
    const part = requireMotionValue(
      prepareAim(context, clock(context), gaze(), "operands[0]"),
    );
    for (const time of [0, 0.5, LAST])
      within(missed(context, part, time, "head", FORWARD, MARK), 1e-3, time);
  });

  test("a frozen aim holds the line it opened on", async () => {
    const context = motionActionContext(await BODY, {});
    const part = requireMotionValue(prepareAim(
      context,
      clock(context),
      { ...gaze(), track: "frozen" },
      "operands[0]",
    ));
    for (const time of [0, 0.5, LAST])
      within(missed(context, part, time, "head", FORWARD, MARK), 1e-2, time);
  });

  test("a held tool's own line passes through the mark", async () => {
    const context = (await heldToolContext()).context({});
    const tool: IAutoMovieRigidTransform = context.prop("tool").prop.frame;
    const hand: IAutoMovieResolvedBone = bone(
      context,
      context.entry.posture,
      "rightHand",
    );
    const inHand: IAutoMovieRigidTransform =
      AutoMovieCoreRigidTransform.prepareRelative({
        position: hand.worldPosition,
        rotation: hand.worldRotation,
      })(tool);
    // A mark a little off the tool's present line, inside the wrist's range.
    const line: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      tool.rotation,
      { x: 1, y: 0, z: 0 },
    );
    const mark: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      AutoMovieCoreVector3.addScaled(tool.position, line, 1),
      AutoMovieCoreQuaternion.rotateVector(tool.rotation, { x: 0, y: 0.1, z: 0 }),
    );
    const part = requireMotionValue(prepareAim(context, clock(context), {
      start: "start",
      end: "end",
      effector: { type: "held", prop: "tool" },
      root: "rightUpperArm",
      axis: { x: 1, y: 0, z: 0 },
      target: world(mark),
    }, "operands[0]"));
    assert.ok(
      missed(
        context,
        part,
        0.5,
        "rightHand",
        { x: 1, y: 0, z: 0 },
        mark,
        inHand,
      ) < 1e-2,
    );
  });

  test("a mark behind the body refuses with the angle left", async () => {
    const context = motionActionContext(await BODY, {});
    const finding = readMotionFinding(prepareAim(context, clock(context), {
      ...gaze(),
      target: world({ x: 0, y: 1.5, z: -2 }),
    }, "operands[3]"));
    assert.deepEqual(
      [finding.kind, finding.axis],
      ["reach", "operands[3].props.target"],
    );
    assert.ok(Number(finding.value) > 45);
  });

  test("a root that does not carry the axis refuses", async () => {
    const context = motionActionContext(await BODY, {});
    const finding = readMotionFinding(prepareAim(
      context,
      clock(context),
      { ...gaze(), root: "leftUpperLeg" },
      "operands[0]",
    ));
    assert.deepEqual(
      [finding.axis, finding.value],
      ["operands[0].props.root", "leftUpperLeg"],
    );
  });

  test("an axis without a direction and a delay into the future refuse", async () => {
    const context = motionActionContext(await BODY, {});
    const refused = (props: Partial<Props>): string | undefined =>
      readMotionFinding(prepareAim(
        context, clock(context), { ...gaze(), ...props }, "operands[0]",
      )).axis;
    for (const z of [0, NaN, Infinity])
      assert.equal(refused({ axis: { x: 0, y: 0, z } }), "operands[0].props.axis");
    for (const delay of [-0.1, NaN])
      assert.equal(refused({ delay }), "operands[0].props.delay");
  });
});

/** An aim that holds its whole window, so every second of it is on the mark. */
function gaze(): Props {
  return {
    start: "start",
    end: "end",
    rise: 0,
    fall: 0,
    effector: { type: "bone", bone: "head" },
    root: "neck",
    axis: FORWARD,
    target: world(MARK),
  };
}

function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position, rotation: AutoMovieCoreQuaternion.identity() },
  };
}

function clock(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPhases<Instant> {
  return requireMotionValue(prepareAuthoredHumanPhaseSequenceResult(context, {
    phases: [{ name: "aim", length: 1, fixed: true, event: false }],
  }));
}

function bone(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
  name: AutoMovieHumanoidBone,
): IAutoMovieResolvedBone {
  return context.body.poseResolution.resolveMap(
    AutoMovieMotionHumanPosture.prepareDisplay(context.body)(posture),
  )[AutoMovieCoreBoneIndex[name]]!;
}

/** Assert an angle stays under its bound, naming the angle found. */
function within(degrees: number, bound: number, time: number): void {
  assert.ok(degrees < bound, `${degrees} degrees off at ${time} s`);
}

/** The degrees between the displayed axis and the line from its origin to the mark. */
function missed(
  context: IAutoMovieMotionHumanActionContext,
  part: IAutoMovieMotionHumanPreparedPart,
  time: number,
  carrier: AutoMovieHumanoidBone,
  axis: IAutoMovieVector3,
  mark: IAutoMovieVector3,
  offset: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieCoreQuaternion.identity(),
  },
): number {
  const posture: IAutoMovieMotionHumanPosture = requireMotionValue(
    prepareHumanBeneathObservation({
      ...context,
      beneath: [...(context.beneath ?? []), part],
    })(time),
  );
  const read: IAutoMovieResolvedBone = bone(context, posture, carrier);
  const carried: IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareCompose({
      position: read.worldPosition,
      rotation: read.worldRotation,
    })(offset);
  return AutoMovieCoreVector3.angleBetween(
    AutoMovieCoreQuaternion.rotateVector(carried.rotation, axis),
    AutoMovieCoreVector3.subtract(mark, carried.position),
  ) * 180 / Math.PI;
}
