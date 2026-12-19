import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartPressSites,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { prepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { prepareFrame as prepareHandFrame } from "../../hand-placement/human-hand/prepareFrame";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareReadPreparedScalar } from "../../prepared-track-sampling/prepareReadPreparedScalar";
import { preparePressSitesAssignments } from "../../press-sites/preparePressSitesAssignments";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { testAffordance } from "../../test/motions/testAffordance";
import { timeHumanOperation } from "../timing/timeHumanOperation";
import { preparePressSites } from "./preparePressSites";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;
function world(point: { x: number; y: number; z: number }): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position: point, rotation: IDENTITY },
  };
}

let body: IAutoMovieMotionHumanBody;
let context: IAutoMovieMotionHumanActionContext;
let tip: { x: number; y: number; z: number };
let leftTip: { x: number; y: number; z: number };
beforeAll(async () => {
  body = await humanFixtureBody("m-average");
  context = motionActionContext(body, {});
  const bones = preparePoseBones(body)(context.entry.pose);
  function entry(side: "left" | "right"): { x: number; y: number; z: number } {
    const hand = bones[
      side === "left"
        ? AutoMovieCoreBoneIndex.leftHand
        : AutoMovieCoreBoneIndex.rightHand
    ]!;
    const offset = prepareOffset(body, side, "indexTip", "flat")().point;
    return AutoMovieCoreVector3.add(
      hand.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(hand.worldRotation, offset),
    );
  }
  tip = entry("right");
  leftTip = entry("left");
});

function phases(): IAutoMovieMotionHumanPhases<string> {
  return requireMotionValue(
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [
        { name: "wait", length: 0.3, fixed: true, event: false },
        { name: "press", length: 0.5, fixed: true, event: false },
        { name: "holdEnd", length: 0.2, fixed: true, event: false },
        { name: "restEnd", length: 0.2, fixed: true, event: false },
        { name: "after", length: 0.2, fixed: true, event: false },
      ],
    }),
  );
}

describe("preparePressSites", () => {
  test("resolves named time, hold and rest instants and reports travel and speed defaults", () => {
    const props: IAutoMovieMotionHumanPartPressSites.IProps<string> = {
      side: "right",
      start: "start",
      contacts: [{
        target: world(tip),
        digit: "indexTip",
        time: "press",
        hold: "holdEnd",
        rest: "restEnd",
      }],
    };
    const clock = phases();
    const plan = requireMotionValue(
      preparePressSites(context, clock, props, "operands[0]"),
    );
    assert.equal(plan.events.find((event) => event.name === "press1")?.time, 0.3);
    const defaults = plan.defaults.map((use) => use.key);
    assert.ok(defaults.includes("press.travel"));
    assert.ok(defaults.includes("trace.velocity"));
    assert.ok(!defaults.includes("press.hold"));
    assert.ok(plan.tracks.length > 0);
    const refused = readMotionFinding(
      timeHumanOperation(context, "length.operation", {
        type: "pressSites",
        props,
      }),
    );
    assert.equal(refused.kind, "parameter");
    assert.equal(refused.axis, "length.operation.contacts[0].time");
  });

  test("reports the hold default on a timed press and refuses invalid travel or order", () => {
    const clock = phases();
    const timed: IAutoMovieMotionHumanPartPressSites.IProps<string> = {
      side: "right",
      start: "start",
      contacts: [{ target: world(tip), digit: "indexTip", time: 0.3 }],
    };
    const plan = requireMotionValue(
      preparePressSites(context, clock, timed, "operands[0]"),
    );
    const defaults = plan.defaults.map((use) => use.key);
    assert.ok(defaults.includes("press.hold"));
    assert.ok(defaults.includes("press.travel"));
    assert.ok(defaults.includes("trace.velocity"));
    const invalid: IAutoMovieMotionHumanPartPressSites.IProps<string> = {
      side: "right",
      start: "start",
      contacts: [{
        target: world(tip),
        digit: "indexTip",
        time: 0.3,
        travel: -0.001,
      }],
    };
    const refused = readMotionFinding(
      preparePressSites(context, clock, invalid, "operands[0]"),
    );
    assert.equal(refused.axis, "operands[0].props.contacts[0].travel");
    const reversed: IAutoMovieMotionHumanPartPressSites.IProps<string> = {
      side: "right",
      start: "start",
      contacts: [{
        target: world(tip),
        digit: "indexTip",
        time: 0.2,
        touch: 0.4,
      }],
    };
    assert.equal(
      readMotionFinding(preparePressSites(context, clock, reversed, "operands[0]")).axis,
      "operands[0].props.contacts[0].touch",
    );
  });

  test("keeps the arm and fits the pressing digit, refusing an unreachable kept site", () => {
    const clock = phases();
    const entry = prepareHandFrame(body, "right", "indexTip")(
      preparePoseBones(body)(context.entry.pose),
    );
    const facing = {
      type: "world" as const,
      transform: {
        position: entry.point,
        rotation: AutoMovieCoreMath.rotationBetween(
          { x: 0, y: 1, z: 0 },
          AutoMovieCoreVector3.scale(entry.normal, -1),
        ),
      },
    };
    const props: IAutoMovieMotionHumanPartPressSites.IProps<string> = {
      side: "right",
      arms: "kept",
      start: "start",
      contacts: [{
        target: facing,
        digit: "indexTip",
        travel: 0,
        touch: 0.1,
        time: 0.3,
        hold: 0.2,
        rest: 0.6,
      }],
    };
    const plan = requireMotionValue(
      preparePressSites(context, clock, props, "operands[0]"),
    );
    assert.ok(
      plan.tracks.some((track) => track.type === "joint" && track.bone === "rightIndexProximal"),
      "the kept arm moves the pressing digit joint",
    );
    assert.ok(
      plan.tracks.every((track) => track.type === "joint"),
      "kept arms add no limb track",
    );
    const far: IAutoMovieMotionHumanPartPressSites.IProps<string> = {
      ...props,
      contacts: [{
        ...props.contacts[0]!,
        target: world({ x: tip.x + 5, y: tip.y, z: tip.z }),
      }],
    };
    const refused = readMotionFinding(
      preparePressSites(context, clock, far, "operands[0]"),
    );
    assert.equal(refused.kind, "reach");
    assert.equal(refused.axis, "operands[0].props.contacts[0].target");
  });

  test("refuses overlapping arm-carried presses and unsupported arm modes", () => {
    const clock = phases();
    const overlap: IAutoMovieMotionHumanPartPressSites.IProps<string> = {
      side: "right",
      start: "start",
      contacts: [
        { target: world(tip), digit: "indexTip", time: "press", hold: "holdEnd" },
        { target: world(tip), digit: "indexTip", time: "press", hold: "holdEnd" },
      ],
    };
    const refused = readMotionFinding(
      preparePressSites(context, clock, overlap, "operands[0]"),
    );
    assert.equal(refused.kind, "parameter");
    assert.equal(refused.axis, "operands[0].props.contacts[1].time");
    const mode = readMotionFinding(
      preparePressSites(
        context,
        clock,
        { ...overlap, contacts: [overlap.contacts[0]!], arms: "free" as never },
        "operands[0]",
      ),
    );
    assert.equal(mode.axis, "operands[0].props.arms");
  });

  test("drives a prop articulation between rest and its declared travel", () => {
    const button: IAutoMovieMotionHumanProp = {
      subject: "button",
      fixed: true,
      frame: {
        position: { x: 0.05, y: 1.12, z: 0.42 },
        rotation: IDENTITY,
      },
      points: {},
      affordances: [
        testAffordance("press", "slider", { x: 0, y: 0, z: 0 }, IDENTITY, {
          travel: 0.018,
        }),
      ],
    };
    const buttonContext = motionActionContext(body, {}, { props: [button] });
    const props: IAutoMovieMotionHumanPartPressSites.IProps<string> = {
      side: "right",
      start: "start",
      contacts: [{
        target: { type: "site", entity: "button", site: "press" },
        digit: "indexTip",
        travel: 0.002,
        time: "press",
        hold: "holdEnd",
        rest: "restEnd",
        drive: "press",
      }],
    };
    const plan = requireMotionValue(
      preparePressSites(buttonContext, phases(), props, "operands[0]"),
    );
    assert.equal(plan.drives.length, 1);
    const drive = plan.drives[0]!;
    assert.equal(drive.prop, "button");
    assert.equal(drive.articulation, "press");
    const read = prepareReadPreparedScalar(drive.travel);
    assert.ok(Math.abs(read(0.3) - 0.018) < 1e-9, "full travel at the press instant");
    assert.ok(Math.abs(read(0.8) - 0.018) < 1e-9, "holds full travel through holdEnd");
    assert.ok(Math.abs(read(1) - 0) < 1e-9, "returns to rest by restEnd");
    assert.ok(
      plan.defaults.some(({ key }) => key === "trace.velocity"),
      "the descent uses the trace speed default",
    );
    assert.ok(
      !plan.defaults.some(({ key }) => key === "press.travel"),
      "an authored travel does not consume the travel default",
    );
    const worldDrive = readMotionFinding(
      preparePressSites(
        buttonContext,
        phases(),
        { ...props, contacts: [{ ...props.contacts[0]!, target: world(tip) }] },
        "operands[0]",
      ),
    );
    assert.equal(worldDrive.kind, "parameter");
    assert.equal(worldDrive.axis, "operands[0].props.contacts[0].drive");
    const missingDrive = readMotionFinding(
      preparePressSites(
        buttonContext,
        phases(),
        { ...props, contacts: [{ ...props.contacts[0]!, drive: "switch" }] },
        "operands[0]",
      ),
    );
    assert.equal(missingDrive.kind, "affordance");
    assert.equal(missingDrive.axis, "operands[0].props.contacts[0].drive");
  });

  test("chooses a target list slot, hand and digit near the entry pose and aligns shared choice rows", () => {
    const farNear = world({ x: tip.x, y: tip.y, z: tip.z + 2 });
    const farFar = world({ x: tip.x, y: tip.y, z: tip.z + 5 });
    const single = requireMotionValue(
      preparePressSitesAssignments(
        context,
        {
          start: "start",
          contacts: [
            { target: world(tip) },
            { target: [farNear, world(leftTip)] },
          ],
        },
        () => 0,
        "operands[0].props",
      ),
    );
    assert.deepEqual([single[0]!.side, single[0]!.digit], ["right", "indexTip"]);
    assert.deepEqual([single[1]!.side, single[1]!.digit], ["left", "indexTip"]);
    assert.deepEqual(single[1]!.target, world(leftTip));

    const grouped = requireMotionValue(
      preparePressSitesAssignments(
        context,
        {
          start: "start",
          contacts: [
            { choice: "pair", target: [world(tip), farNear] },
            { choice: "pair", target: [farFar, world(leftTip)] },
          ],
        },
        () => 0,
        "operands[0].props",
      ),
    );
    assert.deepEqual(
      grouped.map(({ target }) => target),
      [farNear, world(leftTip)],
      "the shared choice takes the same slot for both contacts",
    );

    const forced = requireMotionValue(
      preparePressSitesAssignments(
        context,
        {
          start: "start",
          contacts: [{ target: world(tip), side: "left", digit: "thumbTip" }],
        },
        () => 0,
        "operands[0].props",
      ),
    );
    assert.deepEqual([forced[0]!.side, forced[0]!.digit], ["left", "thumbTip"]);

    const empty = readMotionFinding(
      preparePressSitesAssignments(
        context,
        { start: "start", contacts: [{ target: [] }] },
        () => 0,
        "operands[0].props",
      ),
    );
    assert.equal(empty.kind, "parameter");
    assert.equal(empty.axis, "operands[0].props.contacts[0].target");
    const badDigit = readMotionFinding(
      preparePressSitesAssignments(
        context,
        {
          start: "start",
          contacts: [{ target: world(tip), digit: "pinkyTip" as never }],
        },
        () => 0,
        "operands[0].props",
      ),
    );
    assert.equal(badDigit.kind, "parameter");
    assert.equal(badDigit.axis, "operands[0].props.contacts[0].digit");
  });

  test("honors zero travel and explicit touch, hold and rest without consuming their defaults", () => {
    const props: IAutoMovieMotionHumanPartPressSites.IProps<string> = {
      side: "right",
      start: "start",
      contacts: [{
        target: world(tip),
        digit: "indexTip",
        travel: 0,
        touch: 0.6,
        time: 0.6,
        hold: 0.2,
        rest: 1.2,
      }],
    };
    const plan = requireMotionValue(
      preparePressSites(context, phases(), props, "operands[0]"),
    );
    assert.equal(plan.events.find(({ name }) => name === "press1")?.time, 0.6);
    const keys = plan.defaults.map(({ key }) => key);
    assert.ok(!keys.includes("press.travel"));
    assert.ok(!keys.includes("press.hold"));
  });
});
