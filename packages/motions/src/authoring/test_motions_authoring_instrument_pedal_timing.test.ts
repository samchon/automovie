import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFoot,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Keep the displayed foot and the driven plate on the authored action clock.
 *
 * Scenarios:
 * 1. Approach and return start and end on authored seconds, at a nonzero film offset.
 * 2. Two differently timed strokes drive the plate and hold the ball on it at exact
 *    event boundaries, ramp midpoints and the fully released gap.
 * 3. Unordered ramps and missing outer transfer keys refuse before fitting.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the transfer, physical plate drive and separate refusal scenarios.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Foot.pedal and reads the combined public evaluator, event and curve output with a staged, fixed translating pedal.
 * @evidence contracts/development/testing.md#independent-expectations Uses half the declared travel at each ramp midpoint and the full held share between its exact keys. Checks ground recovery and material contact out of order.
 */
export async function test_motions_authoring_instrument_pedal_timing(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const initial: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const seat: IAutoMovieMotionHumanSeated.ISeat = {
    at: {
      x: 0,
      y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
      z: body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1,
    },
    yaw: 0,
    depth: 0.45,
  };
  const placed = AutoMovieMotionHumanBase.prepareSeating(initial, { seat });
  const options = {
    posture: placed.read(placed.times.seated),
    base: { kind: "seated", seat } as const,
    supports: initial.entry.supports,
    offset: 9,
  };
  const seated: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    options,
  );
  const sockets = AutoMovieMotionHumanFoot.prepareSockets(seated, {
    side: "right",
  });
  const [oldHeel, oldBall] = sockets();
  const oldAnkle: IAutoMovieVector3 = seated.entry.feet.right.ankle;
  const heel: IAutoMovieVector3 = {
    ...oldHeel!.point,
    z: oldHeel!.point.z + 0.04,
  };
  const tilt = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
    -12,
  );
  const relative = (point: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieEngineVector3.add(
    heel,
    AutoMovieEngineQuaternion.rotateVector(
      tilt,
      AutoMovieEngineVector3.subtract(point, oldHeel!.point),
    ),
  );
  const restBall: IAutoMovieVector3 = relative(oldBall!.point);
  const rest: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: relative(oldAnkle),
    rotation: AutoMovieEngineQuaternion.multiply(
      tilt,
      seated.entry.feet.right.rotation,
    ),
  };
  const travel: number = 0.008;
  const rotation = AutoMovieEngineQuaternion.identity();
  const plate: IAutoMovieAffordance = {
    id: "plate",
    kind: "pedal",
    extent: null,
    width: 0.09,
    depth: 0.1,
    travel,
    frame: { translation: restBall, rotation, scale: { x: 1, y: 1, z: 1 } },
  };
  const pedal: IAutoMovieMotionHumanProp = {
    subject: "pedal",
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation },
    points: {},
    affordances: [plate],
    articulateSite: (_site: string, state: Readonly<Record<string, number>>): IAutoMovieAffordance => ({
      ...plate,
      frame: {
        ...plate.frame,
        translation: { ...restBall, y: restBall.y - (state.plate ?? 0) },
      },
    }),
  };
  let fits: number = 0;
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(body, {}, { ...options, props: [pedal] }),
    work: (work): void => {
      if (work.kind === "fit" && work.command === "AutoMovieMotionHumanFoot.pedal") ++fits;
    },
  };
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "play", length: 2, fixed: true }],
  });
  const request = {
    phases,
    side: "right",
    articulation: "plate",
    target: { type: "site", entity: "pedal", site: "plate" },
    staging: { start: 0.1, end: 1.9, clearance: 0.025, at: rest },
    presses: [
      { attack: 0.4, start: 0.56, end: 0.62, released: 0.7 },
      { attack: 0.9, start: 1.1, end: 1.1, released: 1.4, share: 0.5 },
    ],
  } as const;
  const part = AutoMovieMotionHumanFoot.pedal(context, request);
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [part],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const show = (t: number): IAutoMovieMotionHumanFoot.ISocket[] =>
    sockets(read(t, [], undefined, context.entry.posture));
  const beforeReads: number = fits;
  assert(beforeReads > 0);
  const contact: number = AutoMovieEngineFilmTolerance.RIGID;
  for (const [time, share] of [
    [1.25, 0.25],
    [0.62, 1],
    [0.4, 0],
    [0.8, 0],
    [0.48, 0.5],
    [1.4, 0],
    [1.1, 0.5],
    [0.56, 1],
    [1, 0.25],
    [0.66, 0.5],
    [0.7, 0],
    [0.56, 1],
  ] as const) {
    const [shownHeel, shownBall] = show(time);
    assert(
      nclose(readDrive(motion.drives[0]!.travel, time), travel * share, 1e-10),
      `travel at ${time}`,
    );
    assert(
      nclose(shownBall!.point.y, restBall.y - travel * share, contact),
      `ball on plate at ${time}`,
    );
    assert(vclose(shownHeel!.point, heel, contact), `fixed heel at ${time}`);
  }
  for (const time of [1.65, 0.25]) {
    assert(
      show(time)[0]!.point.y > heel.y + 0.01,
      `heel clears the ground at ${time}`,
    );
    assert(
      nclose(readDrive(motion.drives[0]!.travel, time), 0, 1e-10),
      `plate idle at ${time}`,
    );
  }
  for (const time of [0.05, 0.1, 1.9, 1.95])
    assert(vclose(show(time)[1]!.point, oldBall!.point, contact), `entry plant at ${time}`);
  assert.equal(fits, beforeReads);
  assert.deepEqual(part.events, [
    { name: "pedalApproach", time: 0.1 },
    { name: "attack1", time: 0.4 },
    { name: "down1", time: 0.56 },
    { name: "up1", time: 0.62 },
    { name: "released1", time: 0.7 },
    { name: "attack2", time: 0.9 },
    { name: "down2", time: 1.1 },
    { name: "up2", time: 1.1 },
    { name: "released2", time: 1.4 },
    { name: "pedalReturn", time: 1.9 },
  ]);
  assert.equal(part.contacts[0]?.socket, "ball");
  assert.equal(part.contacts[1]?.socket, "heel");
  for (const window of part.contacts) {
    assert(nclose(window.start * phases.end, 0.4, 1e-12));
    assert(nclose(window.end * phases.end, 1.4, 1e-12));
  }
  const missing = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanFoot.pedal(context, {
      ...request,
      presses: [{ start: 0.56, end: 0.62 }],
    }),
  );
  assert.equal(missing?.kind, "parameter");
  assert.equal(missing?.axis, "staging");
  const overlap = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanFoot.pedal(context, {
      ...request,
      presses: [request.presses[0], { ...request.presses[1], attack: 0.69 }],
    }),
  );
  assert.equal(overlap?.kind, "parameter");
  assert.equal(overlap?.axis, "presses[1]");
  assert.equal(fits, beforeReads);
}

/** Evaluate the exposed scalar polynomial segment in its own seconds. */
function readDrive(curve: IAutoMovieMotionHumanPreparedCurve, time: number): number {
  const last: number = curve.times.length - 1;
  const clamped: number = Math.max(
    curve.times[0]!,
    Math.min(curve.times[last]!, time),
  );
  const next: number = curve.times.findIndex((key): boolean => key > clamped);
  const index: number = next === -1 ? last - 1 : next - 1;
  const offset: number = clamped - curve.times[index]!;
  const width: number = curve.degree + 1;
  let result: number = 0;
  for (let i: number = curve.degree; i >= 0; --i)
    result = result * offset + curve.coefficients[index * width + i]!;
  return result;
}
