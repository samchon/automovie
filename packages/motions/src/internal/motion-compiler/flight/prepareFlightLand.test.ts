import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareFlightLand } from "./prepareFlightLand";
import { prepareFlightLandSeconds } from "./prepareFlightLandSeconds";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const SPEED: number = 0.8;

describe("prepareFlightLand", () => {
  test("the body keeps its falling speed at the touch and sinks over both feet before it rests", async () => {
    const { context, phases } = await fixture();
    const landed: IAutoMovieMotionHumanPreparedPart = requireMotionValue(
      prepareFlightLand(context, phases, { time: "start", end: "end" }, "operands[0]"),
    );
    const track = landed.tracks.find(({ type }) => type === "posture");
    assert.ok(track?.type === "posture");
    const read = (t: number): IAutoMovieVector3 => track.read(t).root;
    const step: number = 1e-4;
    assert.ok(Math.abs((read(step).y - read(0).y) / step + SPEED) < 0.002);
    assert.ok(read(0.1).y < read(0).y);
    assert.ok(Math.abs((read(1).y - read(1 - step).y) / step) < 0.002);
    assert.deepEqual(
      landed.contacts.map(({ part }) => part).sort(),
      ["leftFoot", "rightFoot"],
    );
    assert.equal(landed.ends?.kind, "standing");
    assert.equal(
      landed.events.find(({ name }): boolean => name === "touchdown")?.time,
      0,
    );
  });

  test("a drifting body lands on one foot without a jump in velocity and stops over it", async () => {
    const standing: IAutoMovieMotionHumanPosture = motionActionContext(
      await BODY,
      {},
    ).entry.posture;
    const { context, phases } = await fixture({
      velocity: { x: 0, y: -SPEED, z: 0.4 },
      posture: {
        ...standing,
        joints: {
          ...standing.joints,
          rightUpperLeg: [40, 0, 0],
          rightLowerLeg: [80, 0, 0],
        },
        limbs: { leftLeg: standing.limbs.leftLeg! },
      },
    });
    const landed: IAutoMovieMotionHumanPreparedPart = requireMotionValue(
      prepareFlightLand(
        context,
        phases,
        { time: "start", end: "end", feet: "left" },
        "operands[0]",
      ),
    );
    const track = landed.tracks.find(({ type }) => type === "posture");
    assert.ok(track?.type === "posture");
    const read = (t: number): IAutoMovieVector3 => track.read(t).root;
    const step: number = 1e-4;
    assert.ok(Math.abs((read(step).y - read(0).y) / step + SPEED) < 0.002);
    assert.ok(Math.abs((read(step).z - read(0).z) / step - 0.4) < 0.002);
    const sole: IAutoMovieVector3 = track.read(1).limbs.leftLeg!.point as IAutoMovieVector3;
    assert.ok(Math.abs(read(1).x - sole.x) < 0.02);
    assert.deepEqual(landed.contacts.map(({ part }) => part), ["leftFoot"]);
  });

  test("a turning body and its moving joints keep their rates at the touch", async () => {
    const joints: [number, number, number][] = [];
    joints[AutoMovieCoreBoneIndex.spine] = [40, 0, 0];
    const { context, phases } = await fixture({
      velocity: { x: 0, y: -SPEED, z: 0 },
      angular: { x: 0.5, y: 0, z: 0 },
      joints,
    });
    const landed: IAutoMovieMotionHumanPreparedPart = requireMotionValue(
      prepareFlightLand(context, phases, { time: "start", end: "end" }, "operands[0]"),
    );
    const track = landed.tracks.find(({ type }) => type === "posture");
    assert.ok(track?.type === "posture");
    const step: number = 1e-4;
    const [first, next, last] = [track.read(0), track.read(step), track.read(1)];
    const turned: number =
      AutoMovieCoreQuaternion.angle(
        humanPostureHeading(first),
        humanPostureHeading(next),
      ) / step;
    assert.ok(Math.abs(turned - 0.5) < 0.005);
    const spine = (posed: IAutoMovieMotionHumanPosture): number =>
      posed.joints.spine?.[0] ?? 0;
    assert.ok(Math.abs((spine(next) - spine(first)) / step - 40) < 0.2);
    // Both are spent when the body stands.
    assert.ok(Math.abs(last.pitch) < 0.1);
    assert.ok(Math.abs(spine(last) - (context.body.upright.joints.spine?.[0] ?? 0)) < 0.1);
  });

  test("a foot that touches with its ball lowers its heel about it", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry
      .posture;
    const raised: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle({
      x: 1,
      y: 0,
      z: 0,
    })(20);
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...standing.limbs };
    const balls: IAutoMovieVector3[] = [];
    for (const side of ["left", "right"] as const) {
      const goal: IAutoMovieHumanLimbGoal = standing.limbs[`${side}Leg`]!;
      const level: IAutoMovieQuaternion = goal.rotation!;
      const turned: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(level, raised);
      const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")();
      const contact: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        goal.point,
        AutoMovieCoreQuaternion.rotateVector(level, ball),
      );
      balls.push(contact);
      limbs[`${side}Leg`] = {
        ...goal,
        rotation: turned,
        point: AutoMovieCoreVector3.subtract(
          contact,
          AutoMovieCoreQuaternion.rotateVector(turned, ball),
        ),
      };
    }
    const { context, phases } = await fixture({
      velocity: { x: 0, y: -SPEED, z: 0 },
      posture: { ...standing, root: { ...standing.root, y: 0.04 }, limbs },
    });
    const landed: IAutoMovieMotionHumanPreparedPart = requireMotionValue(
      prepareFlightLand(context, phases, { time: "start", end: "end" }, "operands[0]"),
    );
    const track = landed.tracks.find(({ type }) => type === "posture");
    assert.ok(track?.type === "posture");
    const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, "left", "ball")();
    let before: number = Infinity;
    for (let t: number = 0; t <= 1; t += 1 / 60) {
      const goal: IAutoMovieHumanLimbGoal = track.read(t).limbs.leftLeg!;
      const shown: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        goal.point,
        AutoMovieCoreQuaternion.rotateVector(goal.rotation!, ball),
      );
      assert.ok(AutoMovieCoreVector3.distance(shown, balls[0]!) < 1e-3);
      const heel: number = goal.point.y;
      assert.ok(heel <= before + 1e-9);
      before = heel;
    }
    assert.ok(Math.abs(before - standing.limbs.leftLeg!.point.y) < 1e-3);
  });

  test("a soft landing takes the longest time and a hard one settles sooner", async () => {
    const seconds: ReturnType<typeof prepareFlightLandSeconds> =
      prepareFlightLandSeconds(await BODY);
    assert.equal(seconds(SPEED), 1.8);
    assert.ok(seconds(12) < seconds(8));
    assert.ok(seconds(8) < 1.8);
  });

  test("feet too far behind a fast body land it with a warning", async () => {
    const { context, phases } = await fixture({
      velocity: { x: 0, y: -SPEED, z: 3 },
    });
    const result: ReturnType<typeof prepareFlightLand> = prepareFlightLand(
      context,
      phases,
      { time: "start", end: "end" },
      "operands[0]",
    );
    const landed: IAutoMovieMotionHumanPreparedPart = requireMotionValue(result);
    assert.ok(result.success);
    assert.equal(result.warnings?.[0]?.severity, "warning");
    const track = landed.tracks.find(({ type }) => type === "posture");
    assert.ok(track?.type === "posture");
    const step: number = 1e-4;
    assert.ok(
      Math.abs((track.read(step).root.z - track.read(0).root.z) / step - 3) < 0.01,
    );
  });

  test("a landing that has no method refuses at its own field", async () => {
    const { context, phases } = await fixture();
    const refusals: (string | undefined)[] = [
      prepareFlightLand(
        context,
        phases,
        { time: "start", end: "end", feet: "leftFirst" },
        "operands[1]",
      ),
      prepareFlightLand(
        context,
        phases,
        {
          time: "start",
          end: "end",
          give: { type: "cushion", frequency: 2, travel: 0.3 },
        },
        "operands[1]",
      ),
    ].map((result) => readMotionFinding(result).axis);
    assert.deepEqual(refusals, [
      "operands[1].props.feet",
      "operands[1].props.give",
    ]);
  });

  test("a rest before the touchdown refuses", async () => {
    const { context, phases } = await fixture();
    const refused: ReturnType<typeof prepareFlightLand> = prepareFlightLand(
      context,
      phases,
      { time: "end", end: "start" },
      "operands[0]",
    );
    const finding = readMotionFinding(refused);
    assert.equal(finding.axis, "operands[0].props.end");
    assert.equal(finding.kind, "parameter");
    assert.equal(finding.value, 0);
    assert.ok(
      finding.feasible?.kind === "range" &&
        finding.feasible.minimum === 1 &&
        finding.feasible.maximum === 1 &&
        finding.feasible.open === "minimum",
    );
  });

  test("refuses an out-of-range depth, a target on the free foot, and a rising entry on one foot", async () => {
    const { context, phases } = await fixture();
    const deep = prepareFlightLand(
      context,
      phases,
      { time: "start", end: "end", depth: 131 },
      "operands[1]",
    );
    const deepFinding = readMotionFinding(deep);
    assert.equal(deepFinding.kind, "parameter");
    assert.equal(deepFinding.axis, "operands[1].props.depth");
    assert.equal(deepFinding.value, 131);
    assert.ok(deepFinding.feasible?.kind === "range" && deepFinding.feasible.maximum === 130);

    const world = {
      type: "world",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    } as const;
    const free = prepareFlightLand(
      context,
      phases,
      { time: "start", end: "end", feet: "left", target: { right: world } },
      "operands[1]",
    );
    const freeFinding = readMotionFinding(free);
    assert.equal(freeFinding.kind, "reach");
    assert.equal(freeFinding.axis, "operands[1].props.target");

    const rising = await fixture({ velocity: { x: 0, y: 0.5, z: 0 } });
    const lifted = prepareFlightLand(
      rising.context,
      rising.phases,
      { time: "start", end: "end", feet: "left" },
      "operands[1]",
    );
    const liftFinding = readMotionFinding(lifted);
    assert.equal(liftFinding.kind, "parameter");
    assert.equal(liftFinding.axis, "incoming descent");
    assert.equal(liftFinding.value, -0.5);
    assert.ok(
      liftFinding.feasible?.kind === "range" &&
        liftFinding.feasible.minimum === 0 &&
        liftFinding.feasible.open === "minimum",
    );
  });
});

/** A body that falls upright onto the floor with one second to recover. */
async function fixture(
  entry: {
    readonly velocity: IAutoMovieVector3;
    readonly angular?: IAutoMovieVector3;
    readonly joints?: [number, number, number][];
    readonly posture?: IAutoMovieMotionHumanPosture;
  } = { velocity: { x: 0, y: -SPEED, z: 0 } },
): Promise<{
  context: IAutoMovieMotionHumanActionContext;
  phases: IAutoMovieMotionHumanPhases<"start" | "end" | "land">;
}> {
  const { angular, joints, ...rest }: typeof entry = entry;
  const still: IAutoMovieMotionHumanActionContext = motionActionContext(
    await BODY,
    {},
    { base: { kind: "airborne" }, ...rest },
  );
  const context: IAutoMovieMotionHumanActionContext = {
    ...still,
    entry: {
      ...still.entry,
      velocity: {
        ...still.entry.velocity,
        ...(angular === undefined ? {} : { angular }),
        ...(joints === undefined ? {} : { joints }),
      },
    },
  };
  return {
    context,
    phases: requireMotionValue(
      prepareAuthoredHumanPhaseSequenceResult(context, {
        phases: [{ name: "land", length: 1, fixed: true, event: false }],
      }),
    ),
  };
}
