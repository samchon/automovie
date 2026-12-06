import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAffordance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import {
  prepareHumanHandMovingTarget,
} from "../internal/hand-kinematics/prepareHumanHandMovingTarget";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const OUTWARD: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
const ROUNDING: number = 32 * Number.EPSILON;

/**
 * Read the lean through the public prepared operation.
 *
 * Scenarios:
 *
 * 1. A nearby rigid slider keeps its entry pitch and places the root from the
 *    unchanged hip pivot, including the zero-weight endpoints. After planning,
 *    trunk-only reads across the stroke make no shoulder reach observations.
 * 2. A moving articulated slider's held ratio stays at one while its world
 *    frame moves. The lean reads its actual film second and follows that
 *    motion. Elbow preparation and carrier admission retain their
 *    stroke-derived seconds.
 * 3. Far geometry can still refuse at the zero-weight opening read, under the
 *    original endpoint admission.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases name the timed reads, fixed geometry and unreachable endpoint.
 * @evidence contracts/development/testing.md#behavioral-verification The public affordance prepares its normal posture track from typed stationary and articulated slider inputs. The first case counts the track's actual shoulder FK demand.
 * @evidence contracts/development/testing.md#independent-expectations The zero-tip root follows a rotation about the hip. The carrier's quarter progress follows the minimum-jerk polynomial. A changing part frame changes the lean at constant final progress.
 */
export async function test_motions_affordance_operate_lean(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanPosture = motionActionContext(
    body,
    {},
  ).entry.posture;
  const standing: IAutoMovieMotionHumanPosture = {
    ...entry,
    yaw: 0,
    pitch: 0,
    roll: 0,
    limbs: {},
  };
  verifyRigid(body, { ...standing, pitch: 8 });
  verifyAnimated(body, standing);
}

function verifyRigid(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): void {
  const point: IAutoMovieVector3 = {
    x: body.rest[AutoMovieEngineBoneIndex.rightUpperArm]!.x,
    y: body.measure.hipHeight + 0.27,
    z: 0.3,
  };
  const context = motionActionContext<IAutoMovieMotionHumanOperate.IParams>(
    body,
    {
      kind: {
        kind: "slider",
        at: { kind: "point", frame: "world", at: point },
        travel: 0.04,
      },
    },
    { posture, supports: [] },
  );
  const resolution: IAutoMovieMotionHumanBody["poseResolution"] = body.poseResolution;
  const prepareBones: typeof resolution.prepareBones = resolution.prepareBones;
  let shoulderReads: number = 0;
  resolution.prepareBones = (requested) => {
    const demand = prepareBones(requested);
    if (requested.length !== 1 || requested[0] !== "rightUpperArm") return demand;
    const map: typeof demand.map = demand.map;
    demand.map = (pose) => {
      ++shoulderReads;
      return map(pose);
    };
    return demand;
  };
  let motion: IAutoMovieMotionHumanPrepared;
  try {
    motion = AutoMovieMotionHumanAffordance.operate({
      ...context,
      prepareAim: () => () => ({ point, normal: OUTWARD }),
    });
  } finally {
    resolution.prepareBones = prepareBones;
  }
  assert.ok(
    shoulderReads > 0,
    "the fixture observes shoulder FK during preparation",
  );
  shoulderReads = 0;

  const read: IAutoMovieMotionHumanActionPlan.Read = trunk(motion);
  const hip: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const angle: number = (posture.pitch * Math.PI) / 180;
  const expected: IAutoMovieVector3 = {
    x: posture.root.x,
    y: posture.root.y + hip.y - (hip.y * Math.cos(angle) - hip.z * Math.sin(angle)),
    z: posture.root.z + hip.z - (hip.y * Math.sin(angle) + hip.z * Math.cos(angle)),
  };
  const start: number = second(motion, "strokeStart");
  const end: number = second(motion, "strokeEnd");
  const middle: number = (start + end) / 2;
  const first: IAutoMovieMotionHumanPosture = read(middle);
  assert.equal(first.pitch, posture.pitch);
  assert.ok(vclose(first.root, expected, ROUNDING));
  assert.ok(!vclose(first.root, posture.root, ROUNDING));
  for (const time of [motion.end, start, 0, end, middle])
    assert.deepEqual(read(time), first);
  assert.equal(
    shoulderReads,
    0,
    "the admitted affine stroke makes no reach probes",
  );

  point.z += 2 * (body.measure.upperArm + body.measure.forearm);
  assert.throws(
    () => read(0),
    (error) =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "reach" && error.axis === "target",
  );
}

function verifyAnimated(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): void {
  const offset: number = 4;
  const travel: number = 0.02;
  const base = motionActionContext(body, {}, { offset, posture, supports: [] });
  const shoulder: IAutoMovieVector3 = body.poseResolution
    .prepareBones(["rightUpperArm"])
    .map(base.entry.pose)[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const arm: number = body.measure.upperArm + body.measure.forearm;
  const wristOffset: IAutoMovieVector3 = prepareHumanHandMovingTarget(
    body,
    "right",
    { surface: "grip", shape: "relaxed", curl: 40 },
  ).wrist(
    posture,
    { point: ZERO, normal: { x: 0, y: 1, z: 0 } },
    { x: 1, y: 0, z: 0 },
  ).point;
  const position: IAutoMovieVector3 = {
    x: shoulder.x - wristOffset.x,
    y: shoulder.y - wristOffset.y,
    z: shoulder.z - wristOffset.z + 0.78 * arm,
  };
  const frame: IAutoMovieRigidTransform = {
    position,
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const slider: IAutoMovieAffordance = {
    id: "slide",
    kind: "slider",
    extent: null,
    travel: 0.1,
    frame: {
      translation: ZERO,
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle(
        { x: 1, y: 0, z: 0 },
      )(-90),
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const prop: IAutoMovieMotionHumanProp = {
    subject: "moving",
    frame,
    points: {},
    affordances: [slider],
    articulate: (state) => ({
      affordances: [
        {
          ...slider,
          frame: {
            ...slider.frame,
            translation: { ...ZERO, z: state[slider.id] ?? 0 },
          },
        },
      ],
    }),
  };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams> =
    {
      ...base,
      params: {
        kind: {
          kind: "slider",
          at: { kind: "prop", subject: prop.subject, point: slider.id },
          travel,
        },
      },
      prepareAim: () => () => ({ point: position, normal: OUTWARD }),
      prop: () => ({ prop, frame: frameAt }),
    };
  const queried: number[] = [];
  let float: (t: number) => number = () => 0;
  function frameAt(t: number): IAutoMovieRigidTransform {
    queried.push(t);
    return { ...frame, position: { ...position, z: position.z + float(t) } };
  }

  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAffordance.operate(
    context,
  );
  const read: IAutoMovieMotionHumanActionPlan.Read = trunk(motion);
  const ready: number = second(motion, "ready");
  const start: number = second(motion, "strokeStart");
  const end: number = second(motion, "strokeEnd");
  const relax: number = second(motion, "relax");
  const before: number = (ready + start) / 2;
  const middle: number = start + 0.31 * (end - start);
  const held: number = (end + relax) / 2;
  assert.ok(queried.includes(offset + start) && queried.includes(offset + end));
  assert.ok(
    queried.some((time) => nclose(time, offset + (start + end) / 2, ROUNDING)),
  );

  queried.length = 0;
  const over: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAffordance.operate({
      ...context,
      carrier: {
        name: "stand",
        posture: () => posture,
        frame: () => ({
          transform: { position: posture.root, rotation: frame.rotation },
          velocity: ZERO,
          angularVelocity: ZERO,
          acceleration: ZERO,
        }),
      },
    });
  const overStart: number = offset + second(over, "strokeStart");
  const overEnd: number = offset + second(over, "strokeEnd");
  assert.ok(
    queried.some((time) => {
      const u: number = (time - overStart) / (overEnd - overStart);
      return (
        u > 0 &&
        u < 1 &&
        nclose(u ** 3 * (10 - 15 * u + 6 * u ** 2), 0.25, 1e-12)
      );
    }),
  );

  // Give the live placement a triangular outward excursion during the hold.
  // Its opening frame and all elbow preparation dates retain their geometry.
  float = (time) =>
    0.26 * arm * Math.max(0, 1 - Math.abs(time - (offset + held)) / (held - end));
  function sample(time: number, observed: number): IAutoMovieMotionHumanPosture {
    queried.length = 0;
    const value: IAutoMovieMotionHumanPosture = read(time);
    assert.deepEqual(queried, [offset + observed]);
    return value;
  }
  const farther: IAutoMovieMotionHumanPosture = sample(held, held);
  assert.ok(farther.pitch > 0);
  assert.equal(sample(before, before).pitch, 0);
  assert.equal(sample(end, end).pitch, 0);
  assert.equal(sample(middle, middle).pitch, 0);
  assert.equal(sample(0, start).pitch, 0);
  assert.equal(sample(motion.end, end).pitch, 0);
  assert.deepEqual(sample(held, held), farther);
  assert.equal(motion.drives.length, 1);
  assert.equal(motion.drives[0]!.articulation, slider.id);
}

function trunk(
  motion: IAutoMovieMotionHumanPrepared,
): IAutoMovieMotionHumanActionPlan.Read {
  const track: IAutoMovieMotionHumanPreparedPosture | undefined =
    motion.tracks.find(
      (item): item is IAutoMovieMotionHumanPreparedPosture =>
        item.type === "posture",
    );
  assert.ok(track?.prepareRead);
  return track.prepareRead(["root", "trunk"]);
}

function second(motion: IAutoMovieMotionHumanPrepared, name: string): number {
  const event = motion.events.find((item) => item.name === name);
  assert.ok(event);
  return event.time;
}
